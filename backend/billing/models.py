from django.db import models
from django.conf import settings
from django.utils import timezone

TIER_LOW = 'low'
TIER_MEDIUM = 'medium'
TIER_HIGH = 'high'
TIER_CHOICES = [
    (TIER_LOW, 'Low'),
    (TIER_MEDIUM, 'Medium'),
    (TIER_HIGH, 'High'),
]

SECTOR_CALLS = 'calls'
SECTOR_CHAT = 'chat'
SECTOR_IMAGE = 'image'
SECTOR_TRANSCRIPTION = 'transcription'
SECTOR_TTS = 'tts'
SECTOR_DOC_GEN = 'document_generation'
SECTOR_DOC_ANALYSIS = 'document_analysis'
SECTOR_CHOICES = [
    (SECTOR_CALLS, 'Calls'),
    (SECTOR_CHAT, 'Chat'),
    (SECTOR_IMAGE, 'Image'),
    (SECTOR_TRANSCRIPTION, 'Transcription'),
    (SECTOR_TTS, 'Text-to-Speech'),
    (SECTOR_DOC_GEN, 'Document Generation'),
    (SECTOR_DOC_ANALYSIS, 'Document Analysis'),
]


class LexConfig(models.Model):
    base_lex_value_usd = models.DecimalField(max_digits=12, decimal_places=8)
    is_active = models.BooleanField(default=True)
    effective_from = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "LEX Configuration"
        verbose_name_plural = "LEX Configurations"

    def __str__(self):
        return f"1 LEX = ${self.base_lex_value_usd} USD (from {self.effective_from:%Y-%m-%d})"


class ProviderRate(models.Model):
    PROVIDER_OPENAI = 'openai'
    PROVIDER_ANTHROPIC = 'anthropic'
    PROVIDER_ELEVENLABS = 'elevenlabs'
    PROVIDER_CHOICES = [
        (PROVIDER_OPENAI, 'OpenAI'),
        (PROVIDER_ANTHROPIC, 'Anthropic'),
        (PROVIDER_ELEVENLABS, 'ElevenLabs'),
    ]

    UNIT_TOKENS = 'tokens'
    UNIT_CHARACTERS = 'characters'
    UNIT_MINUTES = 'minutes'
    UNIT_CHOICES = [
        (UNIT_TOKENS, 'Tokens'),
        (UNIT_CHARACTERS, 'Characters'),
        (UNIT_MINUTES, 'Minutes'),
    ]

    provider = models.CharField(max_length=20, choices=PROVIDER_CHOICES)
    model_name = models.CharField(max_length=100)
    unit = models.CharField(max_length=20, choices=UNIT_CHOICES)
    input_rate_usd = models.DecimalField(max_digits=20, decimal_places=15)
    output_rate_usd = models.DecimalField(max_digits=20, decimal_places=15)
    cache_rate_usd = models.DecimalField(max_digits=20, decimal_places=15, default=0)
    is_active = models.BooleanField(default=True)
    effective_from = models.DateTimeField()
    effective_to = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Provider Rate"
        verbose_name_plural = "Provider Rates"
        ordering = ['-effective_from']

    def __str__(self):
        return f"{self.provider} / {self.model_name} ({self.unit})"
    

class ProviderBillingSectorConfig(models.Model):
    provider_rate = models.ForeignKey('ProviderRate', on_delete=models.CASCADE, related_name='sector_configs')
    sector = models.CharField(max_length=30, choices=SECTOR_CHOICES)
    tier = models.CharField(max_length=20, choices=TIER_CHOICES)
    output_estimation_ratio = models.DecimalField(
        max_digits=5, decimal_places=2, default=0.15,
        help_text=(
            "Estimated output/input token ratio used for upfront LEX reservation. "
            "Tune per tier as real usage data accumulates — e.g. 0.15 for low (gpt-4o-mini), "
            "0.25 for medium, 0.30 for high."
        ),
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Provider Billing Sector Config"
        verbose_name_plural = "Provider Billing Sector Configs"
        unique_together = ('provider_rate', 'sector', 'tier')

    def __str__(self):
        return f"{self.provider_rate} | {self.sector} / {self.tier}"


class Package(models.Model):

    class Tags(models.TextChoices):
        POPULAR = 'popular', 'Popular'
        BEST_VALUE = 'best_value', 'Best Value'

    country = models.ForeignKey('countries.SupportedCountry', on_delete=models.PROTECT, related_name='packages')
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    price_usd = models.DecimalField(max_digits=12, decimal_places=2)
    lex = models.DecimalField(max_digits=20, decimal_places=8)
    lex_reward = models.DecimalField(max_digits=20, decimal_places=8, default=0, help_text="Bonus LEX awarded on purchase")
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    is_default = models.BooleanField(default=False, help_text="If true, this package is selected by default in the UI during purchase flow")
    tag = models.CharField(max_length=20, choices=Tags.choices, blank=True)
    # External store product identifiers (mirror this row in each platform's store).
    apple_product_id = models.CharField(max_length=255, blank=True, help_text="App Store Connect consumable product id (iOS IAP)")
    stripe_price_id = models.CharField(max_length=255, blank=True, help_text="Stripe Price id (web checkout)")
    google_product_id = models.CharField(max_length=255, blank=True, help_text="Google Play product/SKU id (Android billing)")

    class Meta:
        verbose_name = "Subscription Package"
        verbose_name_plural = "Subscription Packages"
    
    def save(self, *args, **kwargs):
        if self.is_default:
            # Ensure only one default package per country
            Package.objects.filter(country=self.country, is_default=True).update(is_default=False)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.name} (${self.price_usd}, {self.lex} LEX)"


class CountryBillingConfig(models.Model):
    country = models.OneToOneField(
        'countries.SupportedCountry',
        on_delete=models.PROTECT,
        related_name='billing_config',
    )
    fx_rate = models.DecimalField(max_digits=14, decimal_places=6)
    country_multiplier = models.DecimalField(max_digits=8, decimal_places=4, default=1, help_text="Multiplier applied to all users from this country")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Country Billing Config"
        verbose_name_plural = "Country Billing Configs"

    def __str__(self):
        return f"{self.country} — {self.fx_rate} {self.country.currency} per USD , {self.country_multiplier}x"


class PocketLoyaBillingConfig(models.Model):
    input_multiplier = models.DecimalField(max_digits=8, decimal_places=4, default=1, help_text="Global multiplier for input usage applied to all users")
    output_multiplier = models.DecimalField(max_digits=8, decimal_places=4, default=1, help_text="Global multiplier for output usage applied to all users")
    cache_multiplier = models.DecimalField(max_digits=8, decimal_places=4, default=1, help_text="Global multiplier for cache usage applied to all users")
    max_stage_retries = models.PositiveIntegerField(default=3, help_text="Maximum number of times a billing stage can be retried before the operation is permanently rejected")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    class Meta:
        verbose_name = "PocketLoya Billing Config"
        verbose_name_plural = "PocketLoya Billing Configs"

    def __str__(self):
        return f"Multipliers — Input: {self.input_multiplier}x, Output: {self.output_multiplier}x, Cached: {self.cache_multiplier}x"

class SubscriptionPlan(models.Model):
    """
    A recurring 'Pro' plan (prepaid period). Unlike Package (one-off LEX top-up),
    a plan grants a periodic LEX allowance plus perks for `period_days` days.
    Renewal is a repeat payment (mobile money has no card-on-file auto-charge).
    """
    class Tags(models.TextChoices):
        POPULAR = 'popular', 'Popular'
        BEST_VALUE = 'best_value', 'Best Value'

    country = models.ForeignKey('countries.SupportedCountry', on_delete=models.PROTECT, related_name='subscription_plans')
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    price_usd = models.DecimalField(max_digits=12, decimal_places=2)
    period_days = models.PositiveIntegerField(default=30, help_text="Length of one billing period in days")
    lex_grant = models.DecimalField(max_digits=20, decimal_places=8, default=0, help_text="LEX credited to the wallet at the start of each period")
    # Perks
    premium_docs = models.BooleanField(default=True, help_text="Unlocks premium document templates")
    premium_voices = models.BooleanField(default=True, help_text="Unlocks premium / cloned voices")
    included_doc_quota = models.PositiveIntegerField(default=0, help_text="Premium documents generated free per period (0 = none included)")
    is_active = models.BooleanField(default=True)
    is_default = models.BooleanField(default=False, help_text="Default plan highlighted in the UI for this country")
    tag = models.CharField(max_length=20, choices=Tags.choices, blank=True)
    # External store product identifiers (mirror this plan in each platform's store).
    apple_product_id = models.CharField(max_length=255, blank=True, help_text="App Store Connect auto-renewable subscription product id (iOS)")
    stripe_price_id = models.CharField(max_length=255, blank=True, help_text="Stripe Price id (web checkout)")
    google_product_id = models.CharField(max_length=255, blank=True, help_text="Google Play subscription product id (Android billing)")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Subscription Plan"
        verbose_name_plural = "Subscription Plans"

    def save(self, *args, **kwargs):
        if self.is_default:
            SubscriptionPlan.objects.filter(country=self.country, is_default=True).exclude(pk=self.pk).update(is_default=False)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.name} (${self.price_usd}/{self.period_days}d)"


class UserSubscription(models.Model):
    STATUS_ACTIVE = 'active'
    STATUS_EXPIRED = 'expired'
    STATUS_CANCELLED = 'cancelled'
    STATUS_CHOICES = [
        (STATUS_ACTIVE, 'Active'),
        (STATUS_EXPIRED, 'Expired'),
        (STATUS_CANCELLED, 'Cancelled'),
    ]

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='pro_subscription')
    plan = models.ForeignKey(SubscriptionPlan, on_delete=models.PROTECT, related_name='subscriptions')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_ACTIVE)
    started_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    auto_renew = models.BooleanField(default=False, help_text="Reserved for future card-based auto-renewal")
    # Usage within the current period (for the included-document quota).
    period_started_at = models.DateTimeField(null=True, blank=True)
    period_docs_used = models.PositiveIntegerField(default=0, help_text="Premium docs generated in the current period")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "User Subscription"
        verbose_name_plural = "User Subscriptions"
        indexes = [models.Index(fields=['status', 'expires_at'])]

    @property
    def is_active(self) -> bool:
        return self.status == self.STATUS_ACTIVE and self.expires_at > timezone.now()

    def __str__(self):
        return f"{self.user} — {self.plan.name} ({self.status} until {self.expires_at:%Y-%m-%d})"


class UserPackagePurchase(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='subscription',
    )
    package = models.ForeignKey(Package, on_delete=models.PROTECT, related_name='subscriptions')
    amount_paid = models.DecimalField(max_digits=12, decimal_places=2)
    purchase_date = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "User Package Purchase"
        verbose_name_plural = "User Package Purchases"

    def __str__(self):
        return f"{self.user} — {self.package}"


class ExternalPurchase(models.Model):
    """
    Idempotency ledger for completed external payments across every rail
    (mobile money, Apple IAP, Stripe, Google Play). One row per
    (source, external_ref) guarantees a given provider transaction credits the
    wallet exactly once, even when a webhook retries or a StoreKit transaction is
    re-validated on app relaunch.
    """
    SOURCE_MOMO = 'momo'
    SOURCE_APPLE = 'apple'
    SOURCE_STRIPE = 'stripe'
    SOURCE_GOOGLE = 'google'
    SOURCE_CHOICES = [
        (SOURCE_MOMO, 'Mobile Money'),
        (SOURCE_APPLE, 'Apple IAP'),
        (SOURCE_STRIPE, 'Stripe'),
        (SOURCE_GOOGLE, 'Google Play'),
    ]

    source = models.CharField(max_length=20, choices=SOURCE_CHOICES)
    external_ref = models.CharField(
        max_length=255,
        help_text="Provider transaction id (Apple transactionId, Stripe session id, MoMo transaction id, …)",
    )
    original_transaction_id = models.CharField(
        max_length=255, blank=True, db_index=True,
        help_text="Apple originalTransactionId — links auto-renewal notifications back to the first purchase / user",
    )
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name='external_purchases')
    wallet_id = models.CharField(max_length=64, blank=True)
    lex_amount = models.DecimalField(max_digits=20, decimal_places=8, default=0)
    amount_paid = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    currency = models.CharField(max_length=10, blank=True)
    package = models.ForeignKey(Package, null=True, blank=True, on_delete=models.SET_NULL, related_name='external_purchases')
    plan = models.ForeignKey(SubscriptionPlan, null=True, blank=True, on_delete=models.SET_NULL, related_name='external_purchases')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "External Purchase"
        verbose_name_plural = "External Purchases"
        constraints = [
            models.UniqueConstraint(fields=['source', 'external_ref'], name='uniq_external_purchase_ref'),
        ]
        indexes = [models.Index(fields=['user', 'source'])]

    def __str__(self):
        return f"{self.source}:{self.external_ref} → user {self.user_id} ({self.lex_amount} LEX)"
    

class UserBillingPreference(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='billing_preferences',
    )
    sector = models.CharField(max_length=30, choices=SECTOR_CHOICES)
    tier = models.CharField(max_length=20, choices=TIER_CHOICES)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "User Billing Preference"
        verbose_name_plural = "User Billing Preferences"
        unique_together = ('user', 'sector')

    def __str__(self):
        return f"{self.user} — {self.sector} / {self.tier}"


class LexUsage(models.Model):

    OP_GENERATION = 'generation'
    OP_EMBEDDING = 'embedding'
    OP_RETRIEVAL = 'retrieval'
    OP_VOICE = 'voice'
    OP_DOCUMENT = 'document'
    OPERATION_TYPE_CHOICES = [
        (OP_GENERATION, 'Generation'),
        (OP_EMBEDDING, 'Embedding'),
        (OP_RETRIEVAL, 'Retrieval'),
        (OP_VOICE, 'Voice'),
        (OP_DOCUMENT, 'Document'),
    ]

    SUB_CHAT = 'chat'
    SUB_CHAT_STREAM = 'chat_stream'
    SUB_IMAGE_DESCRIBE = 'image_describe'
    SUB_DOC_GEN = 'doc_gen'
    SUB_DOC_ANALYSIS = 'doc_analysis'
    SUB_QUERY_REWRITE = 'query_rewrite'
    SUB_QUERY_EMBED = 'query_embed'
    SUB_STT = 'stt'
    SUB_TTS = 'tts'
    SUB_CALL_SUMMARY = 'call_summary'
    OPERATION_SUBTYPE_CHOICES = [
        (SUB_CHAT, 'Chat'),
        (SUB_CHAT_STREAM, 'Chat (Stream)'),
        (SUB_IMAGE_DESCRIBE, 'Image Description'),
        (SUB_DOC_GEN, 'Document Generation'),
        (SUB_DOC_ANALYSIS, 'Document Analysis'),
        (SUB_QUERY_REWRITE, 'Query Rewrite'),
        (SUB_QUERY_EMBED, 'Query Embedding'),
        (SUB_STT, 'Speech-to-Text'),
        (SUB_TTS, 'Text-to-Speech'),
        (SUB_CALL_SUMMARY, 'Call Summary'),
    ]

    SUBTYPE_TO_TYPE = {
        SUB_CHAT:           OP_GENERATION,
        SUB_CHAT_STREAM:    OP_GENERATION,
        SUB_IMAGE_DESCRIBE: OP_GENERATION,
        SUB_DOC_GEN:        OP_DOCUMENT,
        SUB_DOC_ANALYSIS:   OP_DOCUMENT,
        SUB_QUERY_REWRITE:  OP_RETRIEVAL,
        SUB_QUERY_EMBED:    OP_EMBEDDING,
        SUB_STT:            OP_VOICE,
        SUB_TTS:            OP_VOICE,
        SUB_CALL_SUMMARY:   OP_GENERATION,
    }

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='lex_usage',
    )

    # Classification — all snapshotted at billing time
    sector = models.CharField(max_length=30, choices=SECTOR_CHOICES)
    tier = models.CharField(max_length=10, choices=TIER_CHOICES)
    operation_type = models.CharField(max_length=20, choices=OPERATION_TYPE_CHOICES)
    operation_subtype = models.CharField(max_length=50, choices=OPERATION_SUBTYPE_CHOICES)

    # Provider info — snapshotted
    provider = models.CharField(max_length=20, choices=ProviderRate.PROVIDER_CHOICES)
    model_name = models.CharField(max_length=100)
    unit = models.CharField(max_length=20)

    # Provider-native usage units
    input_units = models.DecimalField(max_digits=20, decimal_places=4, default=0)
    output_units = models.DecimalField(max_digits=20, decimal_places=4, default=0)
    cache_units = models.DecimalField(max_digits=20, decimal_places=4, default=0)

    # Raw provider response for audits and disputes
    raw_usage_payload = models.JSONField(default=dict)

    # Pricing snapshots — frozen at moment of billing
    input_rate_usd = models.DecimalField(max_digits=20, decimal_places=15)
    output_rate_usd = models.DecimalField(max_digits=20, decimal_places=15)
    cache_rate_usd = models.DecimalField(max_digits=20, decimal_places=15, default=0)
    # PocketLoya margin snapshots
    input_multiplier = models.DecimalField(max_digits=8, decimal_places=4)
    output_multiplier = models.DecimalField(max_digits=8, decimal_places=4)
    cache_multiplier = models.DecimalField(max_digits=8, decimal_places=4)
    provider_cost_usd = models.DecimalField(max_digits=20, decimal_places=10)
    base_lex_value_usd = models.DecimalField(max_digits=12, decimal_places=8)
    lex_consumed = models.DecimalField(max_digits=20, decimal_places=8)
    # Country snapshots
    fx_rate = models.DecimalField(max_digits=14, decimal_places=6)
    country_multiplier = models.DecimalField(max_digits=8, decimal_places=4)
    # Fiat equivalent for reporting — wallet deducts lex_consumed, not this
    user_price = models.DecimalField(max_digits=20, decimal_places=6)

    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        self.operation_type = self.SUBTYPE_TO_TYPE[self.operation_subtype]
        super().save(*args, **kwargs)

    class Meta:
        verbose_name = "LEX Usage"
        verbose_name_plural = "LEX Usage"
        indexes = [
            models.Index(fields=['user', 'created_at']),
            models.Index(fields=['sector', 'operation_type']),
        ]

    def __str__(self):
        return f"{self.user} | {self.sector}/{self.operation_type} | {self.lex_consumed} LEX"


class AIUsageOperation(models.Model):
    """
    Authoritative execution tracker for every billable AI stage.
    One row per (idempotency_key, stage suffix) — e.g. "{msg_key}:rewrite".
    Guarantees exactly-once billing: if status=completed, skip the provider
    call and return the cached response_payload reference.

    response_payload stores ONLY lightweight refs — never raw AI content:
      :rewrite  → {"rewritten_query": "..."}   (small string, skip LLM on retry)
      :embed    → {}                            (re-run vector, skip billing)
      :llm      → {"message_id": "<uuid>"}      (read from ChatMessage)
      :image:<> → {"ma_id": <pk>}              (read from MessageAttachment)
      :stt:<>   → {"ma_id": <pk>}              (read from MessageAttachment)
    """

    STATUS_PENDING = 'pending'
    STATUS_COMPLETED = 'completed'
    STATUS_FAILED = 'failed'
    STATUS_CHOICES = [
        (STATUS_PENDING, 'Pending'),
        (STATUS_COMPLETED, 'Completed'),
        (STATUS_FAILED, 'Failed'),
    ]

    idempotency_key = models.CharField(max_length=255, unique=True, db_index=True)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='ai_operations',
    )
    sector = models.CharField(max_length=30, choices=SECTOR_CHOICES)
    operation_subtype = models.CharField(max_length=50, choices=LexUsage.OPERATION_SUBTYPE_CHOICES)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_PENDING)
    retry_count = models.PositiveIntegerField(default=0)
    lex_usage = models.OneToOneField(
        LexUsage,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='operation',
    )
    reservation = models.ForeignKey(
        'LexReservation',
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='operations',
    )
    response_payload = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        verbose_name = "AI Usage Operation"
        verbose_name_plural = "AI Usage Operations"
        indexes = [
            models.Index(fields=['user', 'status']),
            models.Index(fields=['user', 'created_at']),
        ]

    def __str__(self):
        return f"{self.user} | {self.idempotency_key} | {self.status}"


class LexReservation(models.Model):
    STATUS_PENDING = 'pending'
    STATUS_SETTLED = 'settled'
    STATUS_CANCELLED = 'cancelled'
    STATUS_CHOICES = [
        (STATUS_PENDING, 'Pending'),
        (STATUS_SETTLED, 'Settled'),
        (STATUS_CANCELLED, 'Cancelled'),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='lex_reservations',
    )
    # UUID of the wallet debited — string ref, no FK (separate package)
    wallet_id = models.UUIDField()
    sector = models.CharField(max_length=30, choices=SECTOR_CHOICES)
    tier = models.CharField(max_length=10, choices=TIER_CHOICES)
    estimated_lex = models.DecimalField(max_digits=20, decimal_places=8)
    consumed_lex = models.DecimalField(max_digits=20, decimal_places=8, default=0)
    idempotency_key = models.CharField(max_length=255, unique=True, null=True, blank=True, db_index=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_PENDING)
    lex_usage = models.OneToOneField(
        LexUsage,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='reservation',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    settled_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        verbose_name = "LEX Reservation"
        verbose_name_plural = "LEX Reservations"
        indexes = [
            models.Index(fields=['user', 'status']),
        ]

    def __str__(self):
        return f"{self.user} | {self.sector} | {self.estimated_lex} LEX | {self.status}"
