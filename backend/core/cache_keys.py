"""
Single source of truth for cache key names.

Every cached lookup and every invalidation signal references keys from these
classes — never a hardcoded string — so a name can be changed in exactly one
place. Fixed (singleton) keys are class attributes; parameterised keys are
methods. Every key is a fully-known string, so invalidation always deletes the
exact key(s) a change affects (no wildcard / versioning needed).
"""


class BillingCacheKeys:
    # Singletons
    LEX_CONFIG = "lex_config:active"
    POCKETLOYA_BILLING = "pocketloya_billing_config"

    @staticmethod
    def country_config(country_id) -> str:
        return f"country_billing:{country_id}"

    @staticmethod
    def user_tier(user_id, sector: str) -> str:
        return f"user_tier:{user_id}:{sector}"

    @staticmethod
    def sector_rate(sector: str, tier: str) -> str:
        # Keyed by (sector, tier) — exactly the fields on ProviderBillingSectorConfig,
        # so that row's save/delete signal can rebuild and bust this key directly.
        return f"rate:sector:{sector}:{tier}"

    @staticmethod
    def model_rate(provider: str, model_name: str) -> str:
        return f"rate:model:{provider}:{model_name}"


class UserCacheKeys:
    SYSTEM_SETTINGS = "system_settings"
