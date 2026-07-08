from qdrant_client.models import Distance, PointStruct, VectorParams

from ai_app.rag.embeddings import EMBEDDING_DIMENSIONS
from ai_app.rag.qdrant_db import get_client

USER_PROFILES_COLLECTION_SUFFIX = "user_profiles"


def get_user_profiles_collection_name(country_code: str) -> str:
    return f"{country_code}_{USER_PROFILES_COLLECTION_SUFFIX}"


def ensure_user_profiles_collection(country_code: str) -> None:
    client = get_client()
    name = get_user_profiles_collection_name(country_code)
    existing = {c.name for c in client.get_collections().collections}
    if name in existing:
        if client.get_collection(name).config.params.vectors.size == EMBEDDING_DIMENSIONS:
            return
        client.delete_collection(name)
    client.create_collection(
        collection_name=name,
        vectors_config=VectorParams(size=EMBEDDING_DIMENSIONS, distance=Distance.COSINE),
    )


def upsert_user_profile_embedding(
    user_id: int,
    embedding: list[float],
    country_code: str,
    payload: dict | None = None,
) -> None:
    """Store/replace a user's profile vector. One point per user, keyed by user PK."""
    ensure_user_profiles_collection(country_code)
    get_client().upsert(
        collection_name=get_user_profiles_collection_name(country_code),
        points=[PointStruct(id=user_id, vector=embedding, payload=payload or {})],
    )


def delete_user_profile_embedding(user_id: int, country_code: str) -> None:
    """Remove a user's profile vector (e.g. on account deletion)."""
    client = get_client()
    name = get_user_profiles_collection_name(country_code)
    if name not in {c.name for c in client.get_collections().collections}:
        return
    client.delete(collection_name=name, points_selector=[user_id])
