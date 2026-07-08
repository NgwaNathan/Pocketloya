import logging

from celery import shared_task

logger = logging.getLogger(__name__)


@shared_task(bind=True, max_retries=3, default_retry_delay=60)
def credit_referrer(self, referrer_id: int) -> None:
    """Top up the referrer's default wallet with the configured referral reward."""
    try:
        from users.models import User, SystemSettings
        from wallets.services import WalletService, WalletTopUpService

        referrer = User.objects.get(pk=referrer_id)
        reward   = SystemSettings.get().referrer_wallet_credits

        if reward <= 0:
            logger.info("credit_referrer | reward is 0 — skipping user=%s", referrer_id)
            return

        wallets = WalletService.list_wallets_for_user(user_id=str(referrer.pk))
        wallet  = wallets.filter(default_wallet=True).first()
        if not wallet:
            logger.warning("credit_referrer | no default wallet for referrer %s", referrer_id)
            return

        WalletTopUpService.top_up_wallet(
            user_id=str(referrer.pk),
            wallet_id=wallet.id,
            amount=reward,
        )
        logger.info(
            "credit_referrer | %.2f LEX credited to referrer %s",
            reward, referrer_id,
        )

    except Exception as exc:
        logger.exception("credit_referrer | failed for referrer %s", referrer_id)
        raise self.retry(exc=exc)


@shared_task(bind=True, max_retries=3, default_retry_delay=30)
def embed_user_profile(self, user_id: int) -> None:
    """
    (Re)compute and persist a user's profile embedding.

    Enqueued from the UserProfile post_save signal when the 'about me' content
    changes, so we embed exactly once per meaningful edit rather than on every
    login / DYK delivery / starters fetch.
    """
    try:
        from users.embedding import ensure_profile_embedding
        from users.models import UserProfile

        try:
            profile = UserProfile.objects.select_related('user__country').get(user_id=user_id)
        except UserProfile.DoesNotExist:
            logger.info("embed_user_profile | no profile for user %s — skipping", user_id)
            return

        ensure_profile_embedding(profile, force=True)

    except Exception as exc:
        logger.exception("embed_user_profile | failed for user %s", user_id)
        raise self.retry(exc=exc)
