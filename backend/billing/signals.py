"""
Cache invalidation for billing config.

Each config model deletes exactly the cache key(s) its change affects, keyed off
the row's own fields (see core.cache_keys). A ProviderRate edit fans out to the
sector/tier keys via its reverse relation (rate.sector_configs); a delete of that
rate cascade-deletes those configs, whose own post_delete handlers bust the keys.
"""
import logging

from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from core.cache_keys import BillingCacheKeys
from core.config_cache import invalidate

logger = logging.getLogger(__name__)


@receiver([post_save, post_delete], sender='billing.LexConfig')
def _bust_lex_config(**_kwargs):
    invalidate(BillingCacheKeys.LEX_CONFIG)


@receiver([post_save, post_delete], sender='billing.PocketLoyaBillingConfig')
def _bust_pocketloya_config(**_kwargs):
    invalidate(BillingCacheKeys.POCKETLOYA_BILLING)


@receiver([post_save, post_delete], sender='billing.CountryBillingConfig')
def _bust_country_config(instance, **_kwargs):
    invalidate(BillingCacheKeys.country_config(instance.country_id))


@receiver([post_save, post_delete], sender='billing.UserBillingPreference')
def _bust_user_tier(instance, **_kwargs):
    invalidate(BillingCacheKeys.user_tier(instance.user_id, instance.sector))


@receiver([post_save, post_delete], sender='billing.ProviderBillingSectorConfig')
def _bust_sector_rate(instance, **_kwargs):
    # The row carries sector + tier, so the exact key is known.
    invalidate(BillingCacheKeys.sector_rate(instance.sector, instance.tier))


@receiver([post_save, post_delete], sender='billing.ProviderRate')
def _bust_provider_rate(instance, **_kwargs):
    # Direct by-model key from the row, plus every sector/tier this rate feeds.
    # On delete the cascaded sector configs fire their own post_delete (above),
    # but busting here too is cheap and covers the post_save case.
    keys = [BillingCacheKeys.model_rate(instance.provider, instance.model_name)]
    try:
        for sc in instance.sector_configs.all():
            keys.append(BillingCacheKeys.sector_rate(sc.sector, sc.tier))
    except Exception:
        logger.exception("billing cache | failed to enumerate sector_configs for rate %s", instance.pk)
    invalidate(*keys)
