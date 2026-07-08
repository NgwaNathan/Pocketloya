"""
Billing service — the single entry point for all LEX computation.

Responsibilities:
  - resolve the user's tier for a given sector (via UserBillingPreference)
  - look up the active ProviderRate for that sector/tier
  - compute provider cost from raw usage units, applying PocketLoya global multipliers
  - normalize provider cost into LEX
  - apply FX rate and country multiplier for fiat reporting
  - create immutable LexUsage ledger rows
  - coordinate pre-call reservation and post-call settlement with the wallet
"""

from __future__ import annotations

import logging
from decimal import Decimal

from django.db import transaction
from django.db.models import F
from django.utils import timezone

from core.cache_keys import BillingCacheKeys
from core.config_cache import get_cached
from wallets.exceptions import InsufficientWalletBalanceError
from wallets.services import WalletDebitService, WalletService, WalletTopUpService

logger = logging.getLogger(__name__)

def _estimate_image_input_tokens(width: int, height: int) -> int:
    """
    Estimate vision-model input tokens from image dimensions.
    Algorithm: fit the image to a 2048px longest side (matching most providers'
    internal resize step), then apply ~1 token per 70 pixels.
    This is an approximation for pre-flight budgeting; actual billing always
    uses the real token count returned by the API.
    """
    max_dim = max(width, height)
    if max_dim > 2048:
        scale = 2048 / max_dim
        width  = int(width  * scale)
        height = int(height * scale)
    return max(int(width * height / 70), 500)


# Fixed token estimates used for pre-flight cost reservation
_SYSTEM_PROMPT_TOKENS = 700   # legal assistant system prompt (~700 tokens measured)
_RAG_CONTEXT_TOKENS   = 800   # 3 chunks × ~265 tokens average — tuned to real usage
_MAX_OUTPUT_TOKENS    = 600   # hard cap set in generator.py
_REWRITE_SYSTEM_TOKENS = 200  # system prompt for the query rewriter
_REWRITE_MAX_OUTPUT    = 120  # max_tokens set in retriever.py

from .models import (
    AIUsageOperation,
    LexConfig,
    LexReservation,
    LexUsage,
    PocketLoyaBillingConfig,
    ProviderBillingSectorConfig,
    ProviderRate,
)


class BillingError(Exception):
    pass


class InsufficientLexError(BillingError):
    """Raised when the user's wallet has insufficient LEX to cover the reservation."""
    pass


class MaxRetriesExceededError(BillingError):
    """Raised when a billing stage has been retried past the configured limit."""
    pass


class BudgetCeilingExceeded(BillingError):
    """Raised when consumed LEX exceeds 1.5× the reserved amount mid-pipeline."""
    pass


INSUFFICIENT_LEX_MESSAGES = {
    "en":  "You've run out of LEX credits. Please top up your wallet to continue.",
    "fr":  "Vous n'avez plus de crédits LEX. Veuillez recharger votre portefeuille pour continuer.",
}


# ---------------------------------------------------------------------------
# Internal lookups
# ---------------------------------------------------------------------------

def _active_lex_config() -> LexConfig:
    def _load():
        return (
            LexConfig.objects
            .filter(is_active=True, effective_from__lte=timezone.now())
            .order_by('-effective_from')
            .first()
        )
    config = get_cached(BillingCacheKeys.LEX_CONFIG, _load)
    if not config:
        raise BillingError("No active LEX configuration found.")
    return config


def _poketloya_billing_config() -> PocketLoyaBillingConfig:
    config = get_cached(
        BillingCacheKeys.POCKETLOYA_BILLING,
        lambda: PocketLoyaBillingConfig.objects.filter(pk=1).first(),
    )
    if not config:
        raise BillingError("PocketLoya billing config not found.")
    return config


def _get_user_tier(user, sector: str) -> str:
    """Returns the user's chosen tier for a sector; defaults to 'low' if not set."""
    def _load():
        return (
            user.billing_preferences
            .filter(sector=sector)
            .values_list('tier', flat=True)
            .first()
            or 'low'
        )
    return get_cached(BillingCacheKeys.user_tier(user.id, sector), _load)


def _sector_rate_and_ratio(sector: str, tier: str) -> tuple[ProviderRate, Decimal]:
    """
    Returns (active ProviderRate, output_estimation_ratio) for a sector/tier.

    Cached under one (sector, tier) key — the same fields on
    ProviderBillingSectorConfig — so that row's save/delete signal rebuilds and
    busts this exact key. The cached tuple holds the rate (scalar fields only)
    and the ratio, so no related-object access happens on a cache hit.
    """
    def _load():
        from django.db.models import Q
        now = timezone.now()
        config = (
            ProviderBillingSectorConfig.objects
            .select_related('provider_rate')
            .filter(
                sector=sector,
                tier=tier,
                provider_rate__is_active=True,
                provider_rate__effective_from__lte=now,
            )
            .filter(
                Q(provider_rate__effective_to__isnull=True) | Q(provider_rate__effective_to__gt=now)
            )
            .order_by('-provider_rate__effective_from')
            .first()
        )
        if not config:
            return None
        return (config.provider_rate, config.output_estimation_ratio)

    result = get_cached(BillingCacheKeys.sector_rate(sector, tier), _load)
    if not result:
        raise BillingError(f"No active provider rate configured for sector={sector} tier={tier}.")
    return result


def _provider_rate_for_sector(sector: str, tier: str) -> ProviderRate:
    """Returns the active ProviderRate configured for the given sector and tier."""
    return _sector_rate_and_ratio(sector, tier)[0]


def _rate_by_model(provider: str, model_name: str) -> ProviderRate:
    """Direct rate lookup by provider+model — used for fixed-model operations (vision, STT)."""
    def _load():
        from django.db.models import Q
        now = timezone.now()
        return (
            ProviderRate.objects
            .filter(
                provider=provider,
                model_name=model_name,
                is_active=True,
                effective_from__lte=now,
            )
            .filter(Q(effective_to__isnull=True) | Q(effective_to__gt=now))
            .order_by('-effective_from')
            .first()
        )
    rate = get_cached(BillingCacheKeys.model_rate(provider, model_name), _load)
    if not rate:
        raise BillingError(f"No active provider rate for {provider}/{model_name}.")
    return rate


def _get_country_config(user):
    from .models import CountryBillingConfig

    country_id = getattr(user, 'country_id', None)
    if not country_id:
        raise BillingError("No billing config found for user country.")

    def _load():
        return CountryBillingConfig.objects.filter(country_id=country_id).first()

    config = get_cached(BillingCacheKeys.country_config(country_id), _load)
    if not config:
        raise BillingError("No billing config found for user country.")
    return config


def _get_default_wallet(user):
    wallets = WalletService.list_wallets_for_user(user_id=str(user.id))
    wallet = wallets.filter(default_wallet=True).first()
    if not wallet:
        raise BillingError("No default wallet found for user.")
    return wallet


# ---------------------------------------------------------------------------
# Core computation
# ---------------------------------------------------------------------------

def compute_lex(
    *,
    rate: ProviderRate,
    config: LexConfig,
    billing_config: PocketLoyaBillingConfig,
    input_units: Decimal,
    output_units: Decimal,
    cache_units: Decimal,
    country_multiplier: Decimal
) -> tuple[Decimal, Decimal]:
    """
    Returns (provider_cost_usd, lex_consumed).

    Global multipliers from PocketLoyaBillingConfig are baked into the provider
    cost before LEX conversion so PocketLoya's margin is already included.
    """
    provider_cost = (
        rate.input_rate_usd * billing_config.input_multiplier * country_multiplier * input_units
        + rate.output_rate_usd * billing_config.output_multiplier * country_multiplier * output_units
        + rate.cache_rate_usd * billing_config.cache_multiplier * cache_units
    )
    lex_consumed = provider_cost / config.base_lex_value_usd
    return provider_cost, lex_consumed


def compute_user_price(
    *,
    lex_consumed: Decimal,
    config: LexConfig,
    fx_rate: Decimal
) -> Decimal:
    """
    Fiat equivalent of lex_consumed in the user's local currency, for reporting only.
    The wallet deducts LEX, not this value.
    """
    return lex_consumed * config.base_lex_value_usd * fx_rate


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

# def reserve_lex(user, sector: str, estimated_lex: Decimal) -> LexReservation:
#     """
#     Pre-call guard. Resolves the user's tier for the sector, debits estimated_lex
#     from the default wallet, and returns a pending LexReservation.
#     Raises InsufficientLexError if the balance is too low.
#     """
#     estimated_lex = Decimal(str(estimated_lex))
#     tier = _get_user_tier(user, sector)
#     wallet = _get_default_wallet(user)

#     try:
#         with transaction.atomic():
#             WalletDebitService.debit_wallet(
#                 user_id=str(user.id),
#                 wallet_id=wallet.id,
#                 amount=estimated_lex,
#             )
#             reservation = LexReservation.objects.create(
#                 user=user,
#                 wallet_id=wallet.id,
#                 sector=sector,
#                 tier=tier,
#                 estimated_lex=estimated_lex,
#                 status=LexReservation.STATUS_PENDING,
#             )
#     except InsufficientWalletBalanceError:
#         raise InsufficientLexError(
#             f"Insufficient LEX balance. Required: {estimated_lex} LEX."
#         )

#     return reservation


# def settle_reservation(
#     reservation: LexReservation,
#     *,
#     operation_type: str,
#     operation_subtype: str,
#     input_units: int | float,
#     output_units: int | float = 0,
#     cache_units: int | float = 0,
#     raw_usage_payload: dict = None,
# ) -> LexUsage:
#     """
#     Post-call settlement. Computes actual LEX using the sector/tier snapshotted on
#     the reservation, refunds any overage to the wallet, writes an immutable LexUsage
#     row, and closes the reservation.

#     provider, model_name, and unit are derived from the configured ProviderRate so
#     they stay consistent with the rate that was used to price the call.
#     """
#     input_units = Decimal(str(input_units))
#     output_units = Decimal(str(output_units))
#     cache_units = Decimal(str(cache_units))

#     config = _active_lex_config()
#     billing_config = _poketloya_billing_config()
#     rate = _provider_rate_for_sector(reservation.sector, reservation.tier)
#     country_config = _get_country_config(reservation.user)

#     provider_cost, lex_consumed = compute_lex(
#         rate=rate,
#         config=config,
#         billing_config=billing_config,
#         input_units=input_units,
#         output_units=output_units,
#         cache_units=cache_units,
#     )
#     user_price = compute_user_price(
#         lex_consumed=lex_consumed,
#         config=config,
#         fx_rate=country_config.fx_rate,
#         country_multiplier=country_config.country_multiplier,
#     )

#     overage = reservation.estimated_lex - lex_consumed

#     with transaction.atomic():
#         if overage > Decimal('0'):
#             WalletTopUpService.top_up_wallet(
#                 user_id=str(reservation.user_id),
#                 wallet_id=reservation.wallet_id,
#                 amount=overage,
#             )

#         usage = LexUsage.objects.create(
#             user=reservation.user,
#             sector=reservation.sector,
#             tier=reservation.tier,
#             operation_type=operation_type,
#             operation_subtype=operation_subtype,
#             provider=rate.provider,
#             model_name=rate.model_name,
#             unit=rate.unit,
#             input_units=input_units,
#             output_units=output_units,
#             cache_units=cache_units,
#             raw_usage_payload=raw_usage_payload or {},
#             input_rate_usd=rate.input_rate_usd,
#             output_rate_usd=rate.output_rate_usd,
#             cache_rate_usd=rate.cache_rate_usd,
#             input_multiplier=billing_config.input_multiplier,
#             output_multiplier=billing_config.output_multiplier,
#             cache_multiplier=billing_config.cache_multiplier,
#             provider_cost_usd=provider_cost,
#             base_lex_value_usd=config.base_lex_value_usd,
#             lex_consumed=lex_consumed,
#             fx_rate=country_config.fx_rate,
#             country_multiplier=country_config.country_multiplier,
#             user_price=user_price,
#         )

#         reservation.status = LexReservation.STATUS_SETTLED
#         reservation.lex_usage = usage
#         reservation.settled_at = timezone.now()
#         reservation.save(update_fields=['status', 'lex_usage', 'settled_at'])

#     return usage


# def cancel_reservation(reservation: LexReservation) -> None:
#     """
#     Call this if the LLM call fails. Refunds the full estimated LEX to the wallet.
#     """
#     with transaction.atomic():
#         WalletTopUpService.top_up_wallet(
#             user_id=str(reservation.user_id),
#             wallet_id=reservation.wallet_id,
#             amount=reservation.estimated_lex,
#         )
#         reservation.status = LexReservation.STATUS_CANCELLED
#         reservation.settled_at = timezone.now()
#         reservation.save(update_fields=['status', 'settled_at'])


# ---------------------------------------------------------------------------
# Idempotency helpers
# ---------------------------------------------------------------------------

def get_or_begin_stage(
    idempotency_key: str,
    user,
    sector: str,
    operation_subtype: str,
    reservation: LexReservation = None,
) -> tuple[AIUsageOperation, bool]:
    """
    Look up or create the operation row for this stage key.

    Returns (op, is_completed):
      - is_completed=True  → stage already succeeded; use op.response_payload,
                             skip the provider call entirely.
      - is_completed=False → proceed with the provider call, then complete_stage().

    Uses create-then-catch-IntegrityError + select_for_update to handle
    concurrent retries safely without a race window.
    """
    from django.db import IntegrityError

    try:
        with transaction.atomic():
            op = AIUsageOperation.objects.create(
                idempotency_key=idempotency_key,
                user=user,
                sector=sector,
                operation_subtype=operation_subtype,
                status=AIUsageOperation.STATUS_PENDING,
                reservation=reservation,
            )
        return op, False
    except IntegrityError:
        # Row already exists — lock it so concurrent retries queue up
        with transaction.atomic():
            op = AIUsageOperation.objects.select_for_update().select_related(
                'reservation'
            ).get(idempotency_key=idempotency_key)
            if op.status == AIUsageOperation.STATUS_COMPLETED:
                return op, True
            max_retries = _poketloya_billing_config().max_stage_retries
            if op.retry_count >= max_retries:
                raise MaxRetriesExceededError(
                    f"Stage '{idempotency_key}' has failed {op.retry_count} times "
                    f"(limit: {max_retries}). Please try again later."
                )
            op.retry_count += 1
            op.save(update_fields=['retry_count', 'updated_at'])
            return op, False


def complete_stage(
    op: AIUsageOperation,
    *,
    input_units: int | float,
    output_units: int | float = 0,
    cache_units: int | float = 0,
    response_payload: dict,
    raw_usage_payload: dict = None,
    provider: str = None,
    model_name: str = None,
) -> LexUsage:
    """
    Record actual usage, mark the stage completed, all in one atomic transaction.

    Two paths:
    - Reservation present: _record_and_track() creates LexUsage + updates consumed_lex.
      No wallet debit — funds were already held at begin_request().
    - No reservation (legacy / call agent): charge_lex() debits wallet directly.

    After committing, the ceiling check aborts the pipeline if consumed > estimated × 1.5.
    """
    input_units  = Decimal(str(input_units))
    output_units = Decimal(str(output_units))
    cache_units  = Decimal(str(cache_units))

    with transaction.atomic():
        if op.reservation_id:
            if not hasattr(op, '_reservation_cache'):
                op.reservation = LexReservation.objects.get(pk=op.reservation_id)
            usage = _record_and_track(
                op,
                input_units=input_units,
                output_units=output_units,
                cache_units=cache_units,
                raw_usage_payload=raw_usage_payload or {},
                provider=provider,
                model_name=model_name,
            )
        else:
            usage = charge_lex(
                op.user,
                sector=op.sector,
                operation_subtype=op.operation_subtype,
                input_units=input_units,
                output_units=output_units,
                cache_units=cache_units,
                raw_usage_payload=raw_usage_payload or {},
                provider=provider,
                model_name=model_name,
            )
        op.status = AIUsageOperation.STATUS_COMPLETED
        op.lex_usage = usage
        op.response_payload = response_payload
        op.completed_at = timezone.now()
        op.save(update_fields=['status', 'lex_usage', 'response_payload', 'completed_at', 'updated_at'])

    # Overage check — the estimate is a pre-authorization gate, not a hard cap.
    # If actual consumption exceeds what was reserved, debit the difference from
    # the wallet. If the wallet cannot cover it, stop gracefully with InsufficientLexError.
    if op.reservation_id:
        with transaction.atomic():
            reservation = LexReservation.objects.select_for_update().get(pk=op.reservation_id)
            overage = reservation.consumed_lex - reservation.estimated_lex
            if overage > Decimal('0'):
                try:
                    WalletDebitService.debit_wallet(
                        user_id=str(reservation.user_id),
                        wallet_id=str(reservation.wallet_id),
                        amount=overage,
                    )
                    reservation.estimated_lex += overage
                    reservation.save(update_fields=['estimated_lex'])
                    logger.info(
                        "complete_stage | overage %.8f LEX debited — reservation %s extended to %.8f",
                        overage, reservation.pk, reservation.estimated_lex,
                    )
                except InsufficientWalletBalanceError:
                    raise InsufficientLexError(
                        f"Insufficient balance to cover usage overage of {overage:.6f} LEX. "
                        f"Please top up your wallet to continue."
                    )

    return usage


def fail_stage(op: AIUsageOperation, error: str) -> None:
    """Mark the stage failed and record the error for debugging."""
    op.status = AIUsageOperation.STATUS_FAILED
    op.response_payload = {**op.response_payload, 'error': error}
    op.save(update_fields=['status', 'response_payload', 'updated_at'])


# ---------------------------------------------------------------------------
# Reservation helpers
# ---------------------------------------------------------------------------

def estimate_request_cost(
    user,
    sector: str,
    question: str,
    image_metadata_list: list = None,
    audio_sizes_bytes: list = None,
    has_history: bool = False,
    recent_messages_text: str = "",
) -> Decimal:
    """
    Estimate the maximum likely LEX cost before any API calls.
    image_metadata_list: list of dicts with at least {width, height} per image attachment.
    Any overestimate is refunded at reconcile_request().
    """
    image_metadata_list = image_metadata_list or []
    audio_sizes_bytes   = audio_sizes_bytes or []
    config         = _active_lex_config()
    billing_config = _poketloya_billing_config()
    tier           = _get_user_tier(user, sector)
    chat_rate, output_ratio = _sector_rate_and_ratio(sector, tier)
    country_config = _get_country_config(user)

    # LLM generation
    history_tokens  = max(0, len(recent_messages_text) // 4)
    question_tokens = max(1, len(question) // 4)
    llm_input  = _SYSTEM_PROMPT_TOKENS + _RAG_CONTEXT_TOKENS + history_tokens + question_tokens
    llm_output = min(int(Decimal(str(llm_input)) * output_ratio), _MAX_OUTPUT_TOKENS)
    _, llm_cost = compute_lex(
        rate=chat_rate, config=config, billing_config=billing_config,
        input_units=Decimal(str(llm_input)),
        output_units=Decimal(str(llm_output)),
        cache_units=Decimal('0'),
        country_multiplier=country_config.country_multiplier
    )

    # Query rewrite — only when session has prior history
    rewrite_cost = Decimal('0')
    if has_history:
        rw_input = _REWRITE_SYSTEM_TOKENS + history_tokens + question_tokens
        _, rw_cost = compute_lex(
            rate=chat_rate, config=config, billing_config=billing_config,
            input_units=Decimal(str(rw_input)),
            output_units=Decimal(str(_REWRITE_MAX_OUTPUT)),
            cache_units=Decimal('0'),
            country_multiplier=country_config.country_multiplier
        )
        rewrite_cost = rw_cost

    # Image attachments — token estimate derived from actual image dimensions
    image_cost = Decimal('0')
    for img_meta in image_metadata_list:
        w = img_meta.get('width')
        h = img_meta.get('height')
        if not w or not h:
            # Dimensions missing — fall back to a conservative fixed estimate
            w, h = 1920, 1080
        try:
            from .models import SECTOR_IMAGE
            img_rate   = _provider_rate_for_sector(SECTOR_IMAGE, tier)
            img_input  = _estimate_image_input_tokens(w, h)
            _, per_img = compute_lex(
                rate=img_rate, config=config, billing_config=billing_config,
                input_units=Decimal(str(img_input)),
                output_units=Decimal('500'),
                cache_units=Decimal('0'),
                country_multiplier=country_config.country_multiplier
            )
            image_cost += per_img
            logger.debug(
                "estimate_request_cost | image %dx%d → %d tokens → %.8f LEX",
                w, h, img_input, per_img,
            )
        except BillingError:
            logger.warning("estimate_request_cost | no image rate configured for tier=%s", tier)

    # Audio attachments — estimate minutes from file size at 128 kbps
    audio_cost = Decimal('0')
    for size_bytes in audio_sizes_bytes:
        try:
            from .models import SECTOR_TRANSCRIPTION
            stt_rate = _provider_rate_for_sector(SECTOR_TRANSCRIPTION, tier)
            minutes = Decimal(str(size_bytes)) / Decimal('128000')
            _, stt_cost = compute_lex(
                rate=stt_rate, config=config, billing_config=billing_config,
                input_units=minutes, output_units=Decimal('0'), cache_units=Decimal('0'),
                country_multiplier=country_config.country_multiplier
            )
            audio_cost += stt_cost
        except BillingError:
            logger.warning("estimate_request_cost | no STT rate configured for tier=%s", tier)

    subtotal = llm_cost + rewrite_cost + image_cost + audio_cost
    # 10% buffer covers embedding cost + output length variance
    return (subtotal * Decimal('1.1')).quantize(Decimal('0.00000001'))


def begin_request(
    user,
    idempotency_key: str,
    sector: str,
    question: str,
    image_metadata_list: list = None,
    audio_sizes_bytes: list = None,
    has_history: bool = False,
    recent_messages_text: str = "",
) -> LexReservation:
    """
    Estimate cost, atomically hold LEX from wallet, and return a LexReservation.
    Raises InsufficientLexError before touching any AI provider if balance is too low.
    Idempotent: returns the existing PENDING reservation if the key already exists
    (retry scenario where the pipeline started but did not finish).
    """
    existing = LexReservation.objects.filter(idempotency_key=idempotency_key).first()
    if existing:
        logger.info("begin_request | reusing reservation key=%s status=%s", idempotency_key, existing.status)
        return existing

    estimated = estimate_request_cost(
        user, sector, question,
        image_metadata_list=image_metadata_list,
        audio_sizes_bytes=audio_sizes_bytes,
        has_history=has_history,
        recent_messages_text=recent_messages_text,
    )
    tier   = _get_user_tier(user, sector)
    wallet = _get_default_wallet(user)

    logger.info("begin_request | key=%s estimated=%.8f LEX tier=%s", idempotency_key, estimated, tier)

    try:
        with transaction.atomic():
            WalletDebitService.debit_wallet(
                user_id=str(user.id),
                wallet_id=wallet.id,
                amount=estimated,
            )
            reservation = LexReservation.objects.create(
                user=user,
                wallet_id=wallet.id,
                sector=sector,
                tier=tier,
                estimated_lex=estimated,
                consumed_lex=Decimal('0'),
                idempotency_key=idempotency_key,
                status=LexReservation.STATUS_PENDING,
            )
    except InsufficientWalletBalanceError:
        raise InsufficientLexError(
            f"Insufficient LEX. Required approximately {estimated:.6f} LEX."
        )

    logger.info("begin_request | reservation %s created — held %.8f LEX", reservation.pk, estimated)
    return reservation


def _record_and_track(
    op: AIUsageOperation,
    *,
    input_units: Decimal,
    output_units: Decimal,
    cache_units: Decimal,
    raw_usage_payload: dict,
    provider: str = None,
    model_name: str = None,
) -> LexUsage:
    """
    Create an immutable LexUsage row and atomically increment reservation.consumed_lex.
    Does NOT debit the wallet — funds were already held at begin_request().
    Must be called inside a transaction (complete_stage wraps it).
    """
    reservation = op.reservation
    tier        = reservation.tier

    rate = (
        _rate_by_model(provider, model_name)
        if provider and model_name
        else _provider_rate_for_sector(reservation.sector, tier)
    )
    config         = _active_lex_config()
    billing_config = _poketloya_billing_config()
    country_config = _get_country_config(op.user)

    provider_cost, lex_consumed = compute_lex(
        rate=rate, config=config, billing_config=billing_config,
        input_units=input_units, output_units=output_units, cache_units=cache_units,
        country_multiplier=country_config.country_multiplier
    )
    user_price = compute_user_price(
        lex_consumed=lex_consumed, config=config,
        fx_rate=country_config.fx_rate,
    )

    usage = LexUsage.objects.create(
        user=op.user,
        sector=reservation.sector,
        tier=tier,
        operation_subtype=op.operation_subtype,
        provider=rate.provider,
        model_name=rate.model_name,
        unit=rate.unit,
        input_units=input_units,
        output_units=output_units,
        cache_units=cache_units,
        raw_usage_payload=raw_usage_payload,
        input_rate_usd=rate.input_rate_usd,
        output_rate_usd=rate.output_rate_usd,
        cache_rate_usd=rate.cache_rate_usd,
        input_multiplier=billing_config.input_multiplier,
        output_multiplier=billing_config.output_multiplier,
        cache_multiplier=billing_config.cache_multiplier,
        provider_cost_usd=provider_cost,
        base_lex_value_usd=config.base_lex_value_usd,
        lex_consumed=lex_consumed,
        fx_rate=country_config.fx_rate,
        country_multiplier=country_config.country_multiplier,
        user_price=user_price,
    )

    # Atomic increment so concurrent stage completions don't race
    LexReservation.objects.filter(pk=reservation.pk).update(
        consumed_lex=F('consumed_lex') + lex_consumed
    )

    logger.info(
        "_record_and_track | stage=%s consumed=%.8f LEX reservation=%s",
        op.idempotency_key, lex_consumed, reservation.pk,
    )
    return usage


def reconcile_request(reservation: LexReservation) -> None:
    """
    Release unused LEX back to the wallet and mark the reservation settled.
    Called in the consumer's finally block after every pipeline run.

    Concurrency: select_for_update acquires a row-level lock so two simultaneous
    calls (consumer finally + stale-reconciler task) cannot both refund.
    The second caller reads status=SETTLED and returns immediately.
    """
    with transaction.atomic():
        reservation = LexReservation.objects.select_for_update().get(pk=reservation.pk)

        if reservation.status != LexReservation.STATUS_PENDING:
            logger.debug("reconcile_request | reservation %s already %s", reservation.pk, reservation.status)
            return

        unused = max(Decimal('0'), reservation.estimated_lex - reservation.consumed_lex)

        if unused > Decimal('0'):
            WalletTopUpService.top_up_wallet(
                user_id=str(reservation.user_id),
                wallet_id=str(reservation.wallet_id),
                amount=unused,
            )

        reservation.status     = LexReservation.STATUS_SETTLED
        reservation.settled_at = timezone.now()
        reservation.save(update_fields=['status', 'settled_at'])

    logger.info(
        "reconcile_request | reservation %s settled — estimated=%.8f consumed=%.8f refunded=%.8f",
        reservation.pk, reservation.estimated_lex, reservation.consumed_lex, unused,
    )


def get_sector_rate(user, sector: str) -> ProviderRate:
    """
    Returns the ProviderRate for the user's chosen tier in the given sector.
    Call this before the LLM call to know which provider/model to use.
    """
    tier = _get_user_tier(user, sector)
    return _provider_rate_for_sector(sector, tier)


def get_wallet_balance(user) -> Decimal:
    """Returns the user's current default wallet balance in LEX."""
    wallet = _get_default_wallet(user)
    wallets = WalletService.list_wallets_for_user(user_id=str(user.id))
    wallet_obj = wallets.filter(pk=wallet.id).first()
    return wallet_obj.balance if wallet_obj else Decimal('0')


def charge_lex(
    user,
    *,
    sector: str,
    operation_subtype: str,
    input_units: int | float,
    output_units: int | float = 0,
    cache_units: int | float = 0,
    raw_usage_payload: dict = None,
    provider: str = None,
    model_name: str = None,
    raise_on_insufficient: bool = False,
) -> LexUsage:
    import logging
    logger = logging.getLogger(__name__)

    input_units = Decimal(str(input_units))
    output_units = Decimal(str(output_units))
    cache_units = Decimal(str(cache_units))

    tier = _get_user_tier(user, sector)
    if provider and model_name:
        rate = _rate_by_model(provider, model_name)
    else:
        rate = _provider_rate_for_sector(sector, tier)
    config = _active_lex_config()
    billing_config = _poketloya_billing_config()
    country_config = _get_country_config(user)
    wallet = _get_default_wallet(user)

    provider_cost, lex_consumed = compute_lex(
        rate=rate,
        config=config,
        billing_config=billing_config,
        input_units=input_units,
        output_units=output_units,
        cache_units=cache_units,
        country_multiplier=country_config.country_multiplier,
    )
    user_price = compute_user_price(
        lex_consumed=lex_consumed,
        config=config,
        fx_rate=country_config.fx_rate
    )

    logger.info(
        "charge_lex | user=%s sector=%s subtype=%s provider_cost_usd=%.8f lex_consumed=%.8f user_price=%.8f",
        user.id, sector, operation_subtype, provider_cost, lex_consumed, user_price,
    )

    with transaction.atomic():
        # A zero charge is normal in the voice pipeline: cancelled/preempted LLM
        # generations emit metrics with 0 tokens, so lex_consumed comes out 0.
        # The wallet rejects a 0 debit (allow_zero=False), so skip the debit but
        # still record the usage row for auditing.
        if lex_consumed > 0:
            try:
                WalletDebitService.debit_wallet(
                    user_id=str(user.id),
                    wallet_id=wallet.id,
                    amount=lex_consumed,
                )
            except InsufficientWalletBalanceError:
                if raise_on_insufficient:
                    raise InsufficientLexError(
                        f"Wallet threshold reached for user {user.id} — call should be terminated."
                    )
                logger.warning(
                    "charge_lex | insufficient balance for user %s (needed %.8f LEX) — usage recorded, debit skipped",
                    user.id, lex_consumed,
                )
        else:
            logger.debug(
                "charge_lex | zero lex_consumed for user %s (sector=%s subtype=%s) — debit skipped",
                user.id, sector, operation_subtype,
            )

        usage = LexUsage.objects.create(
            user=user,
            sector=sector,
            tier=tier,
            operation_subtype=operation_subtype,
            provider=rate.provider,
            model_name=rate.model_name,
            unit=rate.unit,
            input_units=input_units,
            output_units=output_units,
            cache_units=cache_units,
            raw_usage_payload=raw_usage_payload or {},
            input_rate_usd=rate.input_rate_usd,
            output_rate_usd=rate.output_rate_usd,
            cache_rate_usd=rate.cache_rate_usd,
            input_multiplier=billing_config.input_multiplier,
            output_multiplier=billing_config.output_multiplier,
            cache_multiplier=billing_config.cache_multiplier,
            provider_cost_usd=provider_cost,
            base_lex_value_usd=config.base_lex_value_usd,
            lex_consumed=lex_consumed,
            fx_rate=country_config.fx_rate,
            country_multiplier=country_config.country_multiplier,
            user_price=user_price,
        )

    return usage


# ── Subscriptions ────────────────────────────────────────────────────────────

def get_active_subscription(user):
    """Return the user's UserSubscription if it's currently active, else None."""
    from billing.models import UserSubscription
    sub = UserSubscription.objects.filter(user=user).select_related('plan').first()
    if sub and sub.is_active:
        return sub
    return None


def activate_subscription(user, plan):
    """
    Activate or extend the user's subscription by one plan period. Called from
    the payment-success signal. Renewing while still active stacks onto the
    remaining time; each payment starts a fresh quota period (LEX grant is
    credited separately by the wallet top-up in the signal).
    """
    from datetime import timedelta
    from billing.models import UserSubscription

    now = timezone.now()
    sub = UserSubscription.objects.filter(user=user).first()
    base = (
        sub.expires_at
        if (sub and sub.status == UserSubscription.STATUS_ACTIVE and sub.expires_at and sub.expires_at > now)
        else now
    )
    if sub is None:
        sub = UserSubscription(user=user)
    sub.plan = plan
    sub.status = UserSubscription.STATUS_ACTIVE
    sub.expires_at = base + timedelta(days=plan.period_days)
    sub.period_started_at = now
    sub.period_docs_used = 0
    sub.save()
    logger.info("activate_subscription | user=%s plan=%s until=%s", user.pk, plan.pk, sub.expires_at)
    return sub


def credit_purchase(
    *,
    user_id,
    wallet_id,
    lex_amount,
    source,
    external_ref,
    amount_paid=None,
    package_id=None,
    plan_id=None,
    currency='',
    original_transaction_id='',
):
    """
    Idempotently apply a *successful* external payment to a user's account:
    credit LEX, record the package purchase, and/or activate a subscription.

    This is the single sink for every payment rail (mobile money, Apple IAP,
    Stripe, Google Play). Idempotency is keyed on (source, external_ref) via
    ExternalPurchase, so webhook retries and StoreKit re-validation never
    double-credit.

    Returns (external_purchase, created: bool). When created is False the call
    was a duplicate and no side effects were applied.
    """
    from django.contrib.auth import get_user_model
    from billing.models import (
        ExternalPurchase,
        Package,
        SubscriptionPlan,
        UserPackagePurchase,
    )

    amount = Decimal(str(lex_amount or 0))

    with transaction.atomic():
        record, created = ExternalPurchase.objects.get_or_create(
            source=source,
            external_ref=str(external_ref),
            defaults={
                'user_id': user_id,
                'wallet_id': str(wallet_id) if wallet_id else '',
                'lex_amount': amount,
                'amount_paid': amount_paid,
                'package_id': package_id,
                'plan_id': plan_id,
                'currency': currency,
                'original_transaction_id': original_transaction_id or '',
            },
        )
        if not created:
            logger.info(
                "credit_purchase | duplicate ignored source=%s ref=%s user=%s",
                source, external_ref, user_id,
            )
            return record, False

        # Credit the LEX (top-ups and subscription LEX grants).
        if wallet_id and amount > 0:
            WalletTopUpService.top_up_wallet(
                user_id=user_id,
                wallet_id=wallet_id,
                amount=amount,
            )

        User = get_user_model()
        user = User.objects.get(pk=user_id)

        if package_id:
            package = Package.objects.get(pk=package_id)
            UserPackagePurchase.objects.update_or_create(
                user=user,
                defaults={'package': package, 'amount_paid': amount_paid or 0},
            )

        if plan_id:
            plan = SubscriptionPlan.objects.get(pk=plan_id)
            activate_subscription(user, plan)

    logger.info(
        "credit_purchase | applied source=%s ref=%s user=%s lex=%s package=%s plan=%s",
        source, external_ref, user_id, amount, package_id, plan_id,
    )
    return record, True


def has_active_subscription(user) -> bool:
    return get_active_subscription(user) is not None


def subscription_perks(user) -> dict:
    """
    Flattened view of what the user is entitled to right now. Safe to call for
    any user (returns an inactive payload when there's no active subscription).
    """
    sub = get_active_subscription(user)
    if not sub:
        return {
            'active': False,
            'plan': None,
            'expires_at': None,
            'premium_docs': False,
            'premium_voices': False,
            'included_doc_quota': 0,
            'docs_remaining': 0,
        }
    plan = sub.plan
    remaining = max(0, plan.included_doc_quota - sub.period_docs_used)
    return {
        'active': True,
        'plan': plan.name,
        'expires_at': sub.expires_at,
        'premium_docs': plan.premium_docs,
        'premium_voices': plan.premium_voices,
        'included_doc_quota': plan.included_doc_quota,
        'docs_remaining': remaining,
    }
