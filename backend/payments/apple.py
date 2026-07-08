"""
Apple In-App Purchase (StoreKit 2 / App Store Server API) integration.

Two entry points are exercised by the views:

  * verify_transaction(jws) — verify a signed transaction sent by the iOS client
    right after a purchase, and credit the account.
  * handle_notification(signed_payload) — process an App Store Server
    Notification V2 (renewals, refunds, revocations) and update the account.

Both ultimately funnel into billing.service.credit_purchase (source='apple'),
which is idempotent on the Apple transactionId, so re-validation on app relaunch
or a retried notification never double-credits.

Configuration lives in settings.APPLE_IAP. JWS signature verification needs
Apple's root certificates (*.cer, DER) in APPLE_IAP['ROOT_CERT_DIR']; download
them from https://www.apple.com/certificateauthority/ (AppleRootCA-G3, etc.).
"""

import logging
from functools import lru_cache
from pathlib import Path

from django.conf import settings

logger = logging.getLogger(__name__)


class AppleVerificationError(Exception):
    """Raised when a signed transaction / notification cannot be trusted or mapped."""


@lru_cache(maxsize=1)
def _verifier():
    """Build and cache a SignedDataVerifier from configured root certs + environment."""
    from appstoreserverlibrary.signed_data_verifier import SignedDataVerifier
    from appstoreserverlibrary.models.Environment import Environment

    cfg = settings.APPLE_IAP
    cert_dir = Path(cfg["ROOT_CERT_DIR"])
    if not cert_dir.is_dir():
        raise AppleVerificationError(f"Apple root cert dir not found: {cert_dir}")
    root_certs = [p.read_bytes() for p in sorted(cert_dir.glob("*.cer"))]
    if not root_certs:
        raise AppleVerificationError(f"No Apple root certs (*.cer) found in {cert_dir}")

    environment = (
        Environment.SANDBOX
        if str(cfg.get("ENVIRONMENT", "sandbox")).lower() == "sandbox"
        else Environment.PRODUCTION
    )
    app_apple_id = int(cfg["APP_APPLE_ID"]) if cfg.get("APP_APPLE_ID") else None
    return SignedDataVerifier(
        root_certs,
        bool(cfg.get("ENABLE_ONLINE_CHECKS", True)),
        environment,
        cfg["BUNDLE_ID"],
        app_apple_id,
    )


def _decode_transaction(jws: str):
    try:
        return _verifier().verify_and_decode_signed_transaction(jws)
    except AppleVerificationError:
        raise
    except Exception as exc:  # VerificationException and anything unexpected
        raise AppleVerificationError(f"Invalid signed transaction: {exc}") from exc


def _resolve_target(product_id: str):
    """Map an Apple product id to our Package or SubscriptionPlan (mirrored rows)."""
    from billing.models import Package, SubscriptionPlan

    package = Package.objects.filter(apple_product_id=product_id, is_active=True).first()
    if package:
        return package, None
    plan = SubscriptionPlan.objects.filter(apple_product_id=product_id, is_active=True).first()
    if plan:
        return None, plan
    raise AppleVerificationError(f"No active Package/SubscriptionPlan maps to Apple product '{product_id}'")


def _default_wallet_id(user):
    from wallets.services import WalletService

    wallet = (
        WalletService.list_wallets_for_user(user_id=str(user.pk))
        .filter(default_wallet=True)
        .first()
    )
    return wallet.id if wallet else None


def _apply(payload, user):
    """Credit a verified, user-resolved transaction payload. Idempotent."""
    from billing.service import credit_purchase

    package, plan = _resolve_target(payload.productId)
    wallet_id = _default_wallet_id(user)
    original_tx = getattr(payload, "originalTransactionId", "") or ""

    if package:
        lex_amount = package.lex + package.lex_reward
        return credit_purchase(
            user_id=user.pk,
            wallet_id=wallet_id,
            lex_amount=lex_amount,
            source="apple",
            external_ref=payload.transactionId,
            original_transaction_id=original_tx,
            package_id=package.pk,
        )

    return credit_purchase(
        user_id=user.pk,
        wallet_id=wallet_id,
        lex_amount=plan.lex_grant,
        source="apple",
        external_ref=payload.transactionId,
        original_transaction_id=original_tx,
        plan_id=plan.pk,
    )


def verify_transaction(jws: str, user):
    """
    Verify a client-supplied StoreKit 2 signed transaction and credit `user`.
    Returns the decoded payload. Raises AppleVerificationError on any problem.
    """
    payload = _decode_transaction(jws)

    cfg = settings.APPLE_IAP
    if payload.bundleId != cfg["BUNDLE_ID"]:
        raise AppleVerificationError(
            f"Bundle id mismatch: {payload.bundleId} != {cfg['BUNDLE_ID']}"
        )

    _apply(payload, user)
    return payload


def _user_for_original_transaction(original_transaction_id: str):
    """Resolve the buyer from a prior purchase recorded under this original tx id."""
    from billing.models import ExternalPurchase

    record = (
        ExternalPurchase.objects.filter(
            source="apple", original_transaction_id=original_transaction_id
        )
        .order_by("created_at")
        .first()
    )
    return record.user if record else None


def handle_notification(signed_payload: str):
    """
    Process an App Store Server Notification V2. Handles renewals (re-credit /
    extend the subscription) and refunds/revocations (expire the subscription).
    The buyer is resolved from the originalTransactionId recorded at first
    purchase, so the initial authenticated verify call must have run first.
    """
    from appstoreserverlibrary.models.NotificationTypeV2 import NotificationTypeV2

    try:
        notification = _verifier().verify_and_decode_notification(signed_payload)
    except AppleVerificationError:
        raise
    except Exception as exc:
        raise AppleVerificationError(f"Invalid notification: {exc}") from exc

    data = notification.data
    if not data or not getattr(data, "signedTransactionInfo", None):
        logger.info("apple notification %s — no transaction info, ignored", notification.notificationType)
        return notification

    payload = _decode_transaction(data.signedTransactionInfo)
    original_tx = getattr(payload, "originalTransactionId", "") or payload.transactionId
    ntype = notification.notificationType

    user = _user_for_original_transaction(original_tx)
    if user is None:
        logger.warning(
            "apple notification %s for unknown originalTransactionId=%s — ignored",
            ntype, original_tx,
        )
        return notification

    if ntype in (NotificationTypeV2.DID_RENEW, NotificationTypeV2.SUBSCRIBED, NotificationTypeV2.OFFER_REDEEMED):
        # New billing period — credit the grant and extend the subscription.
        _apply(payload, user)
    elif ntype in (NotificationTypeV2.REFUND, NotificationTypeV2.REVOKE, NotificationTypeV2.EXPIRED):
        _expire_subscription(user)
    else:
        logger.info("apple notification %s for user %s — no action", ntype, user.pk)

    return notification


def _expire_subscription(user):
    from billing.models import UserSubscription

    sub = UserSubscription.objects.filter(user=user).first()
    if sub and sub.status == UserSubscription.STATUS_ACTIVE:
        sub.status = UserSubscription.STATUS_CANCELLED
        sub.save(update_fields=["status", "updated_at"])
        logger.info("apple: cancelled subscription for user %s after refund/revoke", user.pk)
