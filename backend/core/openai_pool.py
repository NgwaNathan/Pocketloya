"""
Centralized OpenAI client pool with:

1. **API key rotation** — round-robin across multiple keys so rate limits
   are multiplied by the number of keys.
2. **Redis token bucket** — tracks tokens-per-minute (TPM) per key and
   blocks/waits before sending a request that would exceed the limit.

Usage:
    from core.openai_pool import get_openai_client, get_async_openai_client, acquire_tokens

    # Simple — get a client with the least-loaded key
    client = get_openai_client()

    # With token budget — blocks until capacity is available
    client, key_id = acquire_tokens(estimated_tokens=5000)
    response = client.chat.completions.create(...)
    report_tokens(key_id, response.usage.total_tokens)
"""

import logging
import threading
import time

import redis
from django.conf import settings
from openai import AsyncOpenAI, OpenAI

logger = logging.getLogger("openai_pool")

# ── Configuration ────────────────────────────────────────────────────────────

def _get_api_keys() -> list[str]:
    keys = []
    primary = getattr(settings, "OPENAI_API_KEY", "")
    if primary:
        keys.append(primary)
    extra = getattr(settings, "OPENAI_API_KEYS_EXTRA", "")
    if extra:
        keys.extend(k.strip() for k in extra.split(",") if k.strip())
    return keys

# Default TPM per key — override with OPENAI_TPM_PER_KEY env var.
# Set this to your actual OpenAI tier limit (e.g. 30_000 for Tier 1 gpt-4o).
_DEFAULT_TPM = int(getattr(settings, "OPENAI_TPM_PER_KEY", 30_000))

# How long to wait for capacity before raising (seconds)
_MAX_WAIT = int(getattr(settings, "OPENAI_RATE_LIMIT_WAIT", 60))

# Bucket window in seconds (60 = per-minute)
_WINDOW = 60


# ── Redis connection ─────────────────────────────────────────────────────────

_redis_pool: redis.ConnectionPool | None = None
_pool_lock = threading.Lock()


def _get_redis() -> redis.Redis:
    global _redis_pool
    if _redis_pool is None:
        with _pool_lock:
            if _redis_pool is None:
                url = getattr(settings, "CELERY_BROKER_URL", "redis://redis:6379/0")
                _redis_pool = redis.ConnectionPool.from_url(url, decode_responses=True)
    return redis.Redis(connection_pool=_redis_pool)


# ── Token bucket (sliding window counter) ────────────────────────────────────
#
# Each key gets a Redis key:  "oai_tpm:{key_index}"
# Value = tokens consumed in the current window.
# TTL = _WINDOW seconds (auto-expires, no cleanup needed).

_BUCKET_PREFIX = "oai_tpm"

# Lua script: atomic check-and-increment
_LUA_ACQUIRE = """
local key = KEYS[1]
local requested = tonumber(ARGV[1])
local limit = tonumber(ARGV[2])
local window = tonumber(ARGV[3])

local current = tonumber(redis.call('GET', key) or '0')
if current + requested > limit then
    return -1
end
redis.call('INCRBY', key, requested)
if redis.call('TTL', key) == -1 then
    redis.call('EXPIRE', key, window)
end
return current + requested
"""


def _bucket_key(key_index: int) -> str:
    return f"{_BUCKET_PREFIX}:{key_index}"


def _try_acquire(r: redis.Redis, key_index: int, tokens: int, tpm: int) -> bool:
    result = r.eval(_LUA_ACQUIRE, 1, _bucket_key(key_index), tokens, tpm, _WINDOW)
    return result >= 0


def _get_usage(r: redis.Redis, key_index: int) -> int:
    val = r.get(_bucket_key(key_index))
    return int(val) if val else 0


def report_tokens(key_index: int, actual_tokens: int) -> None:
    """
    Call after a request completes to adjust the bucket if actual usage
    differs from the estimate. Positive delta = used more than estimated.
    """
    # For simplicity we just add any overage. If actual < estimated,
    # the bucket will naturally expire — no need to decrement.
    if actual_tokens <= 0:
        return
    r = _get_redis()
    bk = _bucket_key(key_index)
    pipe = r.pipeline()
    pipe.incrby(bk, actual_tokens)
    pipe.expire(bk, _WINDOW)
    pipe.execute()


# ── Key rotation ─────────────────────────────────────────────────────────────

_counter = 0
_counter_lock = threading.Lock()


def _next_key_index(num_keys: int) -> int:
    global _counter
    with _counter_lock:
        idx = _counter % num_keys
        _counter += 1
    return idx


def _find_best_key(keys: list[str], estimated_tokens: int, tpm: int) -> tuple[int, str] | None:
    """Find the key with the most available capacity."""
    r = _get_redis()
    best_idx = None
    best_remaining = -1

    for i in range(len(keys)):
        usage = _get_usage(r, i)
        remaining = tpm - usage
        if remaining >= estimated_tokens and remaining > best_remaining:
            best_remaining = remaining
            best_idx = i

    if best_idx is not None:
        return best_idx, keys[best_idx]
    return None


# ── Public API ───────────────────────────────────────────────────────────────

def get_openai_client(**kwargs) -> OpenAI:
    """Get a sync OpenAI client using round-robin key rotation."""
    keys = _get_api_keys()
    if not keys:
        raise RuntimeError("No OpenAI API keys configured")
    idx = _next_key_index(len(keys))
    return OpenAI(api_key=keys[idx], **kwargs)


def get_async_openai_client(**kwargs) -> AsyncOpenAI:
    """Get an async OpenAI client using round-robin key rotation."""
    keys = _get_api_keys()
    if not keys:
        raise RuntimeError("No OpenAI API keys configured")
    idx = _next_key_index(len(keys))
    return AsyncOpenAI(api_key=keys[idx], **kwargs)


def acquire_tokens(estimated_tokens: int, tpm: int | None = None) -> tuple[OpenAI, int]:
    """
    Get a sync OpenAI client, blocking until token capacity is available.

    Returns (client, key_index). After the request, call
    report_tokens(key_index, actual_total_tokens) to reconcile.
    """
    keys = _get_api_keys()
    if not keys:
        raise RuntimeError("No OpenAI API keys configured")

    limit = tpm or _DEFAULT_TPM
    r = _get_redis()
    deadline = time.monotonic() + _MAX_WAIT

    while time.monotonic() < deadline:
        # Try the least-loaded key
        best = _find_best_key(keys, estimated_tokens, limit)
        if best is not None:
            idx, api_key = best
            if _try_acquire(r, idx, estimated_tokens, limit):
                logger.debug(
                    "acquire_tokens | key=%d tokens=%d granted", idx, estimated_tokens,
                )
                return OpenAI(api_key=api_key), idx
        # Wait and retry
        time.sleep(1)

    logger.warning(
        "acquire_tokens | timed out waiting for %d tokens across %d keys",
        estimated_tokens, len(keys),
    )
    # Fall through — use round-robin and let OpenAI's own retry handle 429
    idx = _next_key_index(len(keys))
    return OpenAI(api_key=keys[idx]), idx


async def acquire_tokens_async(estimated_tokens: int, tpm: int | None = None) -> tuple[AsyncOpenAI, int]:
    """Async version of acquire_tokens."""
    import asyncio

    keys = _get_api_keys()
    if not keys:
        raise RuntimeError("No OpenAI API keys configured")

    limit = tpm or _DEFAULT_TPM
    r = _get_redis()
    deadline = time.monotonic() + _MAX_WAIT

    while time.monotonic() < deadline:
        best = _find_best_key(keys, estimated_tokens, limit)
        if best is not None:
            idx, api_key = best
            if _try_acquire(r, idx, estimated_tokens, limit):
                return AsyncOpenAI(api_key=api_key), idx
        await asyncio.sleep(1)

    idx = _next_key_index(len(keys))
    return AsyncOpenAI(api_key=keys[idx]), idx
