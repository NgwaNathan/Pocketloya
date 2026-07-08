import math

from kunshort_payment.service import PaymentService
from kunshort_payment.models import PaymentType
from kunshort_payment.providers import SupportedProviders

from billing.models import Package, SubscriptionPlan

_PROVIDER_MAP = {
    'mtn': SupportedProviders.MTN_CAMEROON,
    'orange': SupportedProviders.ORANGE_CAMEROON,
}


def _local_amount_usd(price_usd, country) -> float:
    try:
        fx_rate = float(country.billing_config.fx_rate)
    except Exception:
        fx_rate = 1.0
    return max(1, math.ceil(float(price_usd) * fx_rate))


def _local_amount(package: Package) -> float:
    return _local_amount_usd(package.price_usd, package.country)


def _resolve_payment(provider: str):
    """Return (SupportedProvider, PaymentType) for a provider key, or raise ValueError."""
    supported_provider = _PROVIDER_MAP.get(provider.lower())
    if not supported_provider:
        raise ValueError(f"Unsupported payment provider: {provider}")
    try:
        payment_type = PaymentType.objects.get(
            payment_provider=f"{provider.lower()}_cameroon",
            is_active=True,
        )
    except PaymentType.DoesNotExist:
        raise ValueError(f"No active PaymentType configured for provider: {provider}")
    return supported_provider, payment_type


def initiate_lex_topup(*, user, package: Package, provider: str, phone_number: str, wallet_id):
    supported_provider, payment_type = _resolve_payment(provider)
    payment_service = PaymentService(supported_provider)

    amount = _local_amount(package)

    success, message, transaction = payment_service.initiate_payment(
        user_id=str(user.id),
        amount=amount,
        amount_refundable=amount,
        payment_type=payment_type,
        payment_detail={
            'phone_number': phone_number,
            'lex_amount': str(package.lex + package.lex_reward),
            'wallet_id': str(wallet_id),
            'package_id': str(package.id),
        },
        reference_type='wallet_topup',
        reference_id=str(wallet_id),
    )

    return success, message, transaction


def initiate_subscription(*, user, plan: SubscriptionPlan, provider: str, phone_number: str, wallet_id):
    """
    Start a mobile-money payment for a subscription plan. On success the
    payment_succeeded signal activates the subscription and credits the plan's
    LEX grant to the wallet (via lex_amount).
    """
    supported_provider, payment_type = _resolve_payment(provider)
    payment_service = PaymentService(supported_provider)

    amount = _local_amount_usd(plan.price_usd, plan.country)

    success, message, transaction = payment_service.initiate_payment(
        user_id=str(user.id),
        amount=amount,
        amount_refundable=amount,
        payment_type=payment_type,
        payment_detail={
            'phone_number': phone_number,
            'lex_amount': str(plan.lex_grant),
            'wallet_id': str(wallet_id),
            'plan_id': str(plan.id),
        },
        reference_type='subscription',
        reference_id=str(plan.id),
    )

    return success, message, transaction
