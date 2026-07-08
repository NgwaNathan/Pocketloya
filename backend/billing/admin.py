from django.contrib import admin
from import_export.admin import ImportExportModelAdmin, ExportMixin

from .models import (
    AIUsageOperation,
    CountryBillingConfig,
    ExternalPurchase,
    LexConfig,
    LexReservation,
    LexUsage,
    Package,
    ProviderBillingSectorConfig,
    ProviderRate,
    PocketLoyaBillingConfig,
    SubscriptionPlan,
    UserPackagePurchase,
    UserSubscription,
    UserBillingPreference,
)


@admin.register(LexConfig)
class LexConfigAdmin(ImportExportModelAdmin):
    list_display = ('base_lex_value_usd', 'is_active', 'effective_from', 'created_at')
    list_filter = ('is_active',)
    ordering = ('-effective_from',)


@admin.register(ProviderRate)
class ProviderRateAdmin(ImportExportModelAdmin):
    list_display = ('provider', 'model_name', 'unit', 'input_rate_usd', 'output_rate_usd', 'is_active', 'effective_from', 'effective_to')
    list_filter = ('provider', 'unit', 'is_active')
    search_fields = ('provider', 'model_name')
    ordering = ('-effective_from',)


@admin.register(Package)
class PackageAdmin(ImportExportModelAdmin):
    list_display = ('country__short_name', 'name', 'price_usd', 'lex', 'lex_reward', 'is_active', 'created_at')


@admin.register(SubscriptionPlan)
class SubscriptionPlanAdmin(ImportExportModelAdmin):
    list_display = ('name', 'country', 'price_usd', 'period_days', 'lex_grant', 'premium_docs', 'included_doc_quota', 'is_active', 'is_default')
    list_filter = ('country', 'is_active', 'premium_docs', 'premium_voices')
    search_fields = ('name',)


@admin.register(UserSubscription)
class UserSubscriptionAdmin(ExportMixin, admin.ModelAdmin):
    list_display = ('user', 'plan', 'status', 'started_at', 'expires_at', 'auto_renew', 'period_docs_used')
    list_filter = ('status', 'plan', 'auto_renew')
    search_fields = ('user__phone_number',)
    raw_id_fields = ('user',)
    readonly_fields = ('started_at', 'updated_at')


@admin.register(CountryBillingConfig)
class CountryBillingConfigAdmin(ImportExportModelAdmin):
    list_display = ('country', 'fx_rate', 'country_multiplier', 'updated_at')
    search_fields = ('country__long_name', 'country__iso_code')


@admin.register(UserPackagePurchase)
class UserPackagePurchaseAdmin(ExportMixin, admin.ModelAdmin):
    list_display = ('user', 'package', 'purchase_date', 'amount_paid')
    list_filter = ('package',)
    search_fields = ('user__phone_number',)
    raw_id_fields = ('user',)


@admin.register(ExternalPurchase)
class ExternalPurchaseAdmin(ExportMixin, admin.ModelAdmin):
    list_display = ('source', 'external_ref', 'user', 'lex_amount', 'amount_paid', 'currency', 'package', 'plan', 'created_at')
    list_filter = ('source',)
    search_fields = ('external_ref', 'original_transaction_id', 'user__phone_number')
    raw_id_fields = ('user', 'package', 'plan')
    readonly_fields = (
        'source', 'external_ref', 'original_transaction_id', 'user', 'wallet_id',
        'lex_amount', 'amount_paid', 'currency', 'package', 'plan', 'created_at',
    )

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False


@admin.register(PocketLoyaBillingConfig)
class PocketLoyaBillConfigAdmin(ImportExportModelAdmin):
    list_display = ('input_multiplier', 'output_multiplier', 'cache_multiplier', 'updated_at','max_stage_retries')


@admin.register(ProviderBillingSectorConfig)
class ProviderBillingSectorConfigAdmin(ImportExportModelAdmin):
    list_display = ('provider_rate', 'sector', 'tier', 'output_estimation_ratio', 'updated_at')
    list_filter = ('provider_rate', 'sector', 'tier')
    search_fields = ('provider_rate__provider', 'sector', 'tier')


@admin.register(LexUsage)
class LexUsageAdmin(ExportMixin, admin.ModelAdmin):
    list_display = ('user', 'sector', 'tier', 'operation_type', 'operation_subtype', 'provider', 'model_name', 'input_units', 'output_units', 'lex_consumed', 'user_price', 'created_at')
    list_filter = ('sector', 'tier', 'operation_type', 'provider')
    search_fields = ('user__phone_number', 'model_name', 'operation_subtype')
    raw_id_fields = ('user',)
    readonly_fields = (
        'user', 'sector', 'tier', 'operation_type', 'operation_subtype',
        'provider', 'model_name', 'unit',
        'input_units', 'output_units', 'cache_units', 'raw_usage_payload',
        'input_rate_usd', 'output_rate_usd', 'cache_rate_usd',
        'input_multiplier', 'output_multiplier', 'cache_multiplier',
        'provider_cost_usd', 'base_lex_value_usd', 'lex_consumed',
        'fx_rate', 'country_multiplier', 'user_price', 'created_at',
    )

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(UserBillingPreference)
class UserBillingPreferenceAdmin(ImportExportModelAdmin):
    list_display = ('user', 'sector', 'tier', 'updated_at')
    list_filter = ('sector', 'tier')
    search_fields = ('user__phone_number',)
    raw_id_fields = ('user',)

class AIUsageOperationInline(admin.TabularInline):
    model = AIUsageOperation
    fk_name = 'reservation'
    extra = 0
    fields = ('idempotency_key', 'operation_subtype', 'status', 'lex_usage', 'retry_count', 'completed_at')
    readonly_fields = ('idempotency_key', 'operation_subtype', 'status', 'lex_usage', 'retry_count', 'completed_at')
    show_change_link = True
    can_delete = False
    ordering = ('created_at',)

    def has_add_permission(self, request, _obj=None):
        return False


@admin.register(LexReservation)
class LexReservationAdmin(ExportMixin, admin.ModelAdmin):
    list_display = ('id', 'user', 'sector', 'tier', 'estimated_lex', 'consumed_lex', 'idempotency_key', 'created_at', 'status')
    list_filter = ('sector', 'tier', 'status')
    search_fields = ('user__phone_number', 'idempotency_key')
    raw_id_fields = ('user',)
    readonly_fields = (
        'user', 'sector', 'tier', 'estimated_lex', 'consumed_lex',
        'idempotency_key', 'status', 'settled_at', 'created_at',
    )
    exclude = ('lex_usage',)
    inlines = [AIUsageOperationInline]

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(AIUsageOperation)
class AIUsageOperationAdmin(ExportMixin, admin.ModelAdmin):
    list_display = ('user', 'idempotency_key', 'sector', 'operation_subtype', 'status', 'retry_count', 'created_at', 'completed_at')
    list_filter = ('status', 'sector', 'operation_subtype')
    search_fields = ('user__phone_number', 'idempotency_key')
    raw_id_fields = ('user', 'lex_usage')
    readonly_fields = (
        'idempotency_key', 'user', 'sector', 'operation_subtype',
        'status', 'retry_count', 'lex_usage',
        'response_payload', 'created_at', 'updated_at', 'completed_at',
    )
    ordering = ('-created_at',)

    def has_add_permission(self, _request):
        return False

    def has_change_permission(self, _request, _obj=None):
        return False

    def has_delete_permission(self, _request, _obj=None):
        return False
