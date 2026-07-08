"""
Stripe integration for the web top-up flow.

We use Stripe Checkout (hosted) so no card data ever touches our servers. A
Checkout Session is created for the chosen Package / SubscriptionPlan (mode
'payment' — like mobile money, each plan payment buys exactly one period), and
the `checkout.session.completed` webhook funnels into the shared, idempotent
credit_purchase sink (source='stripe', external_ref=session.id).

Settings: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET.
"""

import logging

from django.conf import settings

logger = logging.getLogger(__name__)


class StripeError(Exception):
    pass


def _client():
    import stripe

    if not settings.STRIPE_SECRET_KEY:
        raise StripeError("STRIPE_SECRET_KEY is not configured")
    stripe.api_key = settings.STRIPE_SECRET_KEY
    return stripe


def create_checkout_session(*, user, wallet_id, package=None, plan=None, success_url, cancel_url):
    """
    Create a Stripe Checkout Session for a package or plan and return it.
    The session carries everything credit_purchase needs in its metadata.
    """
    stripe = _client()

    if package:
        price_id = package.stripe_price_id
        lex_amount = package.lex + package.lex_reward
        metadata = {
            "user_id": str(user.pk),
            "wallet_id": str(wallet_id) if wallet_id else "",
            "lex_amount": str(lex_amount),
            "package_id": str(package.pk),
        }
    elif plan:
        price_id = plan.stripe_price_id
        metadata = {
            "user_id": str(user.pk),
            "wallet_id": str(wallet_id) if wallet_id else "",
            "lex_amount": str(plan.lex_grant),
            "plan_id": str(plan.pk),
        }
    else:
        raise StripeError("create_checkout_session requires a package or a plan")

    if not price_id:
        raise StripeError("The selected item has no stripe_price_id configured")

    try:
        session = stripe.checkout.Session.create(
            mode="payment",
            line_items=[{"price": price_id, "quantity": 1}],
            metadata=metadata,
            payment_intent_data={"metadata": metadata},
            success_url=success_url,
            cancel_url=cancel_url,
            client_reference_id=str(user.pk),
        )
    except Exception as exc:
        raise StripeError(f"Could not create Stripe Checkout session: {exc}") from exc

    return session


def handle_webhook_event(payload: bytes, sig_header: str):
    """
    Verify a Stripe webhook signature and, on checkout.session.completed, credit
    the account. Returns the parsed event. Raises StripeError on bad signature.
    """
    import stripe

    if not settings.STRIPE_WEBHOOK_SECRET:
        raise StripeError("STRIPE_WEBHOOK_SECRET is not configured")

    try:
        event = stripe.Webhook.construct_event(
            payload, sig_header, settings.STRIPE_WEBHOOK_SECRET
        )
    except Exception as exc:
        raise StripeError(f"Invalid Stripe webhook signature: {exc}") from exc

    if event["type"] == "checkout.session.completed":
        _credit_from_session(event["data"]["object"])

    return event


def _credit_from_session(session):
    from billing.service import credit_purchase

    metadata = session.get("metadata") or {}
    user_id = metadata.get("user_id")
    if not user_id:
        logger.warning("stripe checkout.session.completed without user_id metadata; id=%s", session.get("id"))
        return

    amount_total = session.get("amount_total")
    amount_paid = (amount_total / 100) if amount_total is not None else None

    credit_purchase(
        user_id=user_id,
        wallet_id=metadata.get("wallet_id"),
        lex_amount=metadata.get("lex_amount"),
        source="stripe",
        external_ref=session["id"],
        amount_paid=amount_paid,
        package_id=metadata.get("package_id"),
        plan_id=metadata.get("plan_id"),
        currency=(session.get("currency") or "").upper(),
    )
