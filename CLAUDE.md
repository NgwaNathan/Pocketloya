# PoketLoya — Claude Code Rules

## Running Django management commands

**Never** run `python manage.py` directly on the host machine.
**Always** run management commands inside the dev container:

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml exec ai_app python manage.py <command>
```

Shorthand via Makefile targets where they exist (`make migrate`, `make makemigrations`, `make embed`, etc.).
If a Makefile target does not exist for a command, use the full `docker compose ... exec ai_app python manage.py` form.

The dev containers must be running first (`make dev` or `make dev-build`).

## Project layout

| Directory | Purpose |
|-----------|---------|
| `backend/` | Django 6 + Django Channels ASGI backend |
| `backend/ai_app/` | RAG pipeline (embed, retrieve, generate, WebSocket consumers) |
| `backend/countries/` | SupportedCountry model |
| `backend/users/` | Custom user model, phone+OTP auth, referrals, preferences |
| `frontend/` | Frontend app |

## Key settings

- `AUTH_USER_MODEL = 'users.User'`
- ASGI via uvicorn; WebSocket routing in `core/asgi.py`
- Qdrant collections scoped per country: `{country_code}_legal_docs`
