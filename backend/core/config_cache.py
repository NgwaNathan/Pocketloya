"""
Read-through cache for rarely-changing config / reference data.

Contract (get_cached):
    cache miss  -> run the loader (normal DB query) -> write result to cache -> return
    cache hit   -> return the cached value, no DB query

A loader that returns None is NOT cached, so "config genuinely missing" stays a
miss and keeps raising at the call site instead of pinning an empty value.

Freshness comes from explicit invalidation (signals on the config models delete
the exact affected keys); CONFIG_TTL is only a safety net for anything an
invalidation misses (e.g. a scheduled effective_from/effective_to transition
that fires with no save).
"""
from django.core.cache import cache

CONFIG_TTL = 604800  # 1 week — safety net only; real freshness comes from invalidation

_MISS = object()


def get_cached(key, loader, *, timeout=CONFIG_TTL):
    """Return cache[key]; on miss run loader(), store non-None results, return."""
    value = cache.get(key, _MISS)
    if value is _MISS:
        value = loader()
        if value is not None:
            cache.set(key, value, timeout)
    return value


def invalidate(*keys):
    """Delete one or more exact keys from the cache."""
    keys = [k for k in keys if k]
    if keys:
        cache.delete_many(keys)
