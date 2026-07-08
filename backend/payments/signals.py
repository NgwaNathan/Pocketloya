"""
React to kunshort_payment lifecycle signals.

On payment_succeeded: credit the purchased LEX amount to the user's wallet.
On payment_failed: no action needed — wallet was never debited.
"""

import logging

from django.dispatch import receiver

from kunshort_payment.signals import payment_failed, payment_succeeded

logger = logging.getLogger(__name__)


@receiver(payment_succeeded)
def on_payment_succeeded(sender, transaction, **kwargs):
    """Thin adapter: hand a successful mobile-money payment to the shared sink."""
    from billing.service import credit_purchase

    metadata = transaction.payment_detail or {}
    try:
        credit_purchase(
            user_id=transaction.user_id,
            wallet_id=metadata.get('wallet_id'),
            lex_amount=metadata.get('lex_amount'),
            source='momo',
            external_ref=str(transaction.transaction_id),
            amount_paid=transaction.amount,
            package_id=metadata.get('package_id'),
            plan_id=metadata.get('plan_id'),
        )
    except Exception as exc:
        logger.error("Failed to apply mobile-money payment for user %s: %s", transaction.user_id, exc)


@receiver(payment_failed)
def on_payment_failed(sender, transaction, **kwargs):
    # Wallet was never debited — nothing to refund.
    # Notification to user can be added here.
    pass
