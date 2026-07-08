"""
Profile embedding cache.

The user's profile vector (built from the "about me" fields via
UserProfile.get_profile_text) drives personalised DYK facts and conversation
starters. Embedding is expensive, so we compute it once and persist it:

  * UserProfile.profile_embedding  — the cached vector (steady-state query source)
  * UserProfile.embedding_hash     — SHA-256 of the profile text; change-detector
  * Qdrant {country}_user_profiles — one point per user, for future similarity use

It is only recomputed when the profile text changes (hash mismatch) or when a
caller forces it. See users.signals / users.tasks for the async refresh path.
"""
import logging

logger = logging.getLogger(__name__)


def ensure_profile_embedding(profile, *, force: bool = False) -> list[float]:
    """
    Return the user's profile embedding, recomputing only when stale.

    When the cached vector already matches the current profile content the call
    is free (no OpenAI request). Otherwise it embeds once, persists the vector +
    hash to the DB, and upserts the point into the per-country user_profiles
    Qdrant collection.
    """
    if not force and profile.embedding_is_current():
        return profile.profile_embedding

    from django.utils import timezone

    from ai_app.rag.embeddings import embed_texts
    from .qdrant import upsert_user_profile_embedding

    text = profile.get_profile_text()
    vector = embed_texts([text])[0]

    profile.profile_embedding = vector
    profile.embedding_hash = profile.get_profile_hash()
    profile.embedding_updated_at = timezone.now()
    profile.save(update_fields=[
        'profile_embedding', 'embedding_hash', 'embedding_updated_at', 'updated_at',
    ])

    country = getattr(profile.user, 'country', None)
    if country:
        try:
            upsert_user_profile_embedding(
                user_id=profile.user_id,
                embedding=vector,
                country_code=country.country_code,
                payload={'user_id': profile.user_id, 'profile_completed': profile.profile_completed},
            )
        except Exception:
            # The DB cache is the source of truth for query vectors; a Qdrant
            # hiccup should not fail the embedding refresh.
            logger.exception("ensure_profile_embedding | Qdrant upsert failed for user %s", profile.user_id)

    logger.info("ensure_profile_embedding | refreshed embedding for user %s", profile.user_id)
    return vector
