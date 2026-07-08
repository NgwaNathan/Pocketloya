import logging

from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

logger = logging.getLogger(__name__)


@receiver(post_save, sender='users.User')
def create_user_wallet(sender, instance, created, **kwargs):
    if not created:
        return

    try:
        from wallets.services import WalletService, WalletTopUpService
        from .models import SystemSettings

        settings = SystemSettings.get()

        wallet = WalletService.create_wallet(
            user_id=str(instance.pk),
            name="Primary Wallet",
            currency_code=settings.billing_unit,
        )

        if settings.initial_wallet_credits > 0:
            WalletTopUpService.top_up_wallet(
                user_id=str(instance.pk),
                wallet_id=wallet.id,
                amount=settings.initial_wallet_credits,
            )
    except Exception as exc:
        logger.error("create_user_wallet | wallet creation failed for user %s: %s", instance.pk, exc)


@receiver(post_delete, sender='users.User')
def delete_user_wallet(sender, instance, **kwargs):
    try:
        from wallets.models import Wallet
        Wallet.objects.filter(user_id=str(instance.pk)).delete()
    except Exception as exc:
        logger.error("delete_user_wallet | failed for user %s: %s", instance.pk, exc)


@receiver(post_save, sender='users.User')
def reward_referrer_on_signup(sender, instance, created, update_fields, **_kwargs):
    """
    Fires when referred_by is set on a newly registered user.
    The view calls user.save(update_fields=['referred_by']) which is the only
    code path that sets this field — so this signal fires exactly once per referral.
    """
    if created:
        return
    if not update_fields or 'referred_by' not in update_fields:
        return
    if not instance.referred_by_id:
        return

    from users.tasks import credit_referrer
    credit_referrer.delay(instance.referred_by_id)
    logger.info(
        "reward_referrer_on_signup | queued reward task for referrer=%s (new user=%s)",
        instance.referred_by_id, instance.pk,
    )


@receiver([post_save, post_delete], sender='users.SystemSettings')
def bust_system_settings_cache(**_kwargs):
    """Clear the cached SystemSettings singleton when an admin edits it."""
    from core.cache_keys import UserCacheKeys
    from core.config_cache import invalidate
    invalidate(UserCacheKeys.SYSTEM_SETTINGS)


@receiver(post_save, sender='users.UserProfile')
def refresh_profile_embedding(sender, instance, **_kwargs):
    """
    Re-embed a profile only when its 'about me' content changes.

    The cached vector's hash matches the current profile text exactly when the
    embedding is up to date, so a save that merely refreshed the embedding (or
    left the content unchanged) is a no-op here — this also prevents recursion
    with the save performed inside ensure_profile_embedding.
    """
    if instance.embedding_is_current():
        return

    from users.tasks import embed_user_profile
    embed_user_profile.delay(instance.user_id)
    logger.info("refresh_profile_embedding | queued re-embed for user %s", instance.user_id)


@receiver(post_delete, sender='users.UserProfile')
def cleanup_profile_embedding(sender, instance, **_kwargs):
    """Remove the user's vector from the per-country user_profiles collection."""
    country = getattr(instance.user, 'country', None) if instance.user_id else None
    if not country:
        return
    try:
        from users.qdrant import delete_user_profile_embedding
        delete_user_profile_embedding(instance.user_id, country.country_code)
    except Exception as exc:
        logger.error("cleanup_profile_embedding | failed for user %s: %s", instance.user_id, exc)
