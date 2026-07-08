# ── Compose file stacks ──────────────────────────────────────
DEV  = -f docker-compose.yml -f docker-compose.dev.yml
PROD = -f docker-compose.yml -f docker-compose.prod.yml

# ── Dev ──────────────────────────────────────────────────────
.PHONY: dev dev-build dev-down dev-logs dev-shell

dev:                 ## Start dev environment
	docker compose $(DEV) up

dev-build:           ## Build & start dev environment
	docker compose $(DEV) up --build

dev-down:            ## Stop dev environment
	docker compose $(DEV) down

dev-logs:            ## Tail dev logs
	docker compose $(DEV) logs -f

dev-shell:           ## Open a shell in the dev ai_app container
	docker compose $(DEV) exec ai_app bash

# ── Prod ─────────────────────────────────────────────────────
.PHONY: prod prod-build prod-down prod-logs

prod:                ## Start prod environment (detached)
	docker compose $(PROD) up -d

prod-build:          ## Build & start prod environment
	docker compose $(PROD) up -d --build

prod-down:           ## Stop prod environment
	docker compose $(PROD) down

prod-logs:           ## Tail prod logs
	docker compose $(PROD) logs -f

# ── Django management (runs inside dev container) ────────────
.PHONY: migrate makemigrations fetch-acts render-pages clean-docs ingest embed index upload-embeddings ask generate-dyk generate-starters test-dyk import-json translate-french sync-dyk-qdrant sync-starters-qdrant topup-lex dump-config load-config

migrate:             ## Run Django migrations
	docker compose $(DEV) exec ai_app python manage.py migrate

makemigrations:      ## Create Django migrations
	docker compose $(DEV) exec ai_app python manage.py makemigrations

fetch-acts:          ## Download presidential acts of a category from prc.cm (usage: make fetch-acts CATEGORY=laws [LIMIT=15] [OVERWRITE=1])
	docker compose $(DEV) exec ai_app python manage.py fetch_acts --category $(CATEGORY) $(if $(LIMIT),--limit $(LIMIT),) $(if $(OVERWRITE),--overwrite,)

render-pages:        ## Render a doc's PDF pages to PNGs for vision transcription (usage: make render-pages DOC=law_2026_002 [DPI=200] [CLEAN=1])
	docker compose $(DEV) exec ai_app python manage.py render_pages --doc $(DOC) $(if $(DPI),--dpi $(DPI),) $(if $(CLEAN),--clean,)

clean-docs:          ## Clean docs; uses existing cleaned file by default (usage: make clean-docs [DOC=labour_code_cameroon] [FROM_PDF=1])
	docker compose $(DEV) exec ai_app python manage.py clean_docs $(if $(DOC),--doc $(DOC),) $(if $(FROM_PDF),--from-pdf,)

ingest:              ## Parse cleaned text into structured JSON (usage: make ingest DOC=labour_code_cameroon)
	docker compose $(DEV) exec ai_app python manage.py ingest $(if $(DOC),--doc $(DOC),)

embed:               ## Generate embeddings from processed JSON (usage: make embed [DOC=ohada] [SAMPLE=50|-1])
	docker compose $(DEV) exec ai_app python manage.py embed $(if $(DOC),--doc $(DOC),) --sample $(or $(SAMPLE),50)

index:               ## Upload vectors to Qdrant (downloads from S3 if not local) (usage: make index [DOC=ohada] [COUNTRY=+237])
	docker compose $(DEV) exec ai_app python manage.py index_vectors $(if $(DOC),--doc $(DOC),) --country $(or $(COUNTRY),+237)

upload-embeddings:   ## Push local embedded JSON files to S3 (usage: make upload-embeddings [DOC=ohada])
	docker compose $(DEV) exec ai_app python manage.py upload_embeddings $(if $(DOC),--doc $(DOC),)

generate-dyk:        ## Generate DYK facts from legal chunks (usage: make generate-dyk COUNTRY=CM [LIMIT=100] [BATCH=10])
	@test -n "$(COUNTRY)" || (echo "Error: COUNTRY is required. Usage: make generate-dyk COUNTRY=CM"; exit 1)
	docker compose $(DEV) exec ai_app python manage.py generate_dyk \
		--country $(COUNTRY) \
		--limit $(or $(LIMIT),100) \
		--batch $(or $(BATCH),10)

generate-starters:   ## Generate conversation starters from legal chunks (usage: make generate-starters COUNTRY=CM [LIMIT=100] [BATCH=10])
	@test -n "$(COUNTRY)" || (echo "Error: COUNTRY is required. Usage: make generate-starters COUNTRY=CM"; exit 1)
	docker compose $(DEV) exec ai_app python manage.py generate_starters \
		--country $(COUNTRY) \
		--limit $(or $(LIMIT),100) \
		--batch $(or $(BATCH),10)

sync-dyk-qdrant:     ## Sync DYK Qdrant points to DB ids, incremental (usage: make sync-dyk-qdrant COUNTRY=CM [REBUILD=1])
	@test -n "$(COUNTRY)" || (echo "Error: COUNTRY is required, e.g. COUNTRY=CM"; exit 1)
	docker compose $(DEV) exec ai_app python manage.py sync_dyk_qdrant \
		--country $(COUNTRY) \
		$(if $(REBUILD),--rebuild,)

sync-starters-qdrant: ## Sync starters Qdrant points to DB ids, incremental (usage: make sync-starters-qdrant COUNTRY=CM [REBUILD=1])
	@test -n "$(COUNTRY)" || (echo "Error: COUNTRY is required, e.g. COUNTRY=CM"; exit 1)
	docker compose $(DEV) exec ai_app python manage.py sync_starters_qdrant \
		--country $(COUNTRY) \
		$(if $(REBUILD),--rebuild,)

translate-french:    ## Backfill French (text_fr) for DYK facts + starters missing it (usage: make translate-french [MODEL=dyk|starters] [DRY=1])
	docker compose $(DEV) exec ai_app python manage.py translate_french \
		$(if $(MODEL),--model $(MODEL),) \
		$(if $(DRY),--dry-run,)

import-json:         ## Import a JSON file into a model (usage: make import-json MODEL=dyk.DYKFact FILE=/app/data/x.json [KEY=id] [DRY=1])
	@test -n "$(MODEL)" || (echo "Error: MODEL is required, e.g. MODEL=dyk.DYKFact"; exit 1)
	@test -n "$(FILE)" || (echo "Error: FILE is required (path inside container, e.g. /app/data/x.json)"; exit 1)
	docker compose $(DEV) exec ai_app python manage.py import_json \
		--model "$(MODEL)" \
		--file "$(FILE)" \
		$(if $(KEY),--update-key $(KEY),) \
		$(if $(DRY),--dry-run,)

test-dyk:            ## Send a test "Did You Know" push to a user (usage: make test-dyk PHONE=+237... [TEXT="..."] | USERID=1)
	@test -n "$(PHONE)$(USERID)" || (echo "Error: PHONE or USERID is required. Usage: make test-dyk PHONE=+237671906987"; exit 1)
	docker compose $(DEV) exec ai_app python manage.py test_dyk \
		$(if $(PHONE),--phone "$(PHONE)",) \
		$(if $(USERID),--user $(USERID),) \
		$(if $(TEXT),--text "$(TEXT)",)

topup-lex:           ## Credit LEX to a user's wallet (usage: make topup-lex AMOUNT=500 PHONE=+237... | USERID=1)
	@test -n "$(AMOUNT)" || (echo "Error: AMOUNT is required. Usage: make topup-lex AMOUNT=500 PHONE=+237671906987"; exit 1)
	@test -n "$(PHONE)$(USERID)" || (echo "Error: PHONE or USERID is required. Usage: make topup-lex AMOUNT=500 PHONE=+237671906987"; exit 1)
	docker compose $(DEV) exec ai_app python manage.py topup_lex \
		--amount $(AMOUNT) \
		$(if $(PHONE),--phone "$(PHONE)",) \
		$(if $(USERID),--user $(USERID),)

# Config / reference / template data only — no users, chats, wallets, payments,
# generations, deliveries or other user-specific records. PKs are preserved so
# DYK/starter ids stay aligned with their Qdrant points. Add LEGAL=1 to also
# include the legal-document catalog + WhatsApp allowlist.
CONFIG_MODELS = \
	countries.SupportedCountry \
	billing.LexConfig billing.ProviderRate billing.ProviderBillingSectorConfig \
	billing.CountryBillingConfig billing.PocketLoyaBillingConfig billing.Package billing.SubscriptionPlan \
	documents.DocumentTemplate \
	dyk.DYKFact \
	starters.ConversationStarter \
	users.SystemSettings

dump-config:         ## Dump config/reference/template data only (usage: make dump-config [OUT=config_seed.json] [LEGAL=1])
	docker compose $(DEV) exec ai_app python manage.py dumpdata \
		$(CONFIG_MODELS) \
		$(if $(LEGAL),ai_app.LegalDocument ai_app.WhatsAppAllowedNumber,) \
		--indent 2 --output $(or $(OUT),config_seed.json)
	@echo ">>> Written to backend/$(or $(OUT),config_seed.json)"

load-config:         ## Load a config dump into prod (usage: make load-config [FILE=config_seed.json])
	docker compose $(PROD) exec ai_app python manage.py loaddata $(or $(FILE),config_seed.json)

ask:                 ## Ask a legal question (usage: make ask Q="your question" [LANG=fr] [TOP_K=5] [COUNTRY=+237] [COUNTRY_NAME=Cameroon] [NO_CITATION=1])
	@test -n "$(Q)" || (echo "Error: Q is required. Usage: make ask Q=\"your question\""; exit 1)
	docker compose $(DEV) exec ai_app python manage.py ask "$(Q)" \
		--top-k $(or $(TOP_K),3) \
		--country "$(or $(COUNTRY),+237)" \
		--country-name "$(or $(COUNTRY_NAME),Cameroon)" \
		--language $(or $(LANG),en) \
		$(if $(NO_CITATION),--no-citation,)

# ── Setup ────────────────────────────────────────────────────
ROOT_ENV = .env
BACK_ENV = backend/.env

$(ROOT_ENV):
	@echo "Creating $(ROOT_ENV) from .env.sample..."
	@cp .env.sample $(ROOT_ENV)
	@echo ">>> Edit $(ROOT_ENV) with your actual keys."

$(BACK_ENV):
	@echo "Creating $(BACK_ENV) from backend/.env.example..."
	@cp backend/.env.example $(BACK_ENV)
	@echo ">>> Edit $(BACK_ENV) with your actual keys."

.PHONY: env secrets seed-countries seed-subscription-plans setup
env: $(ROOT_ENV) $(BACK_ENV)  ## Generate .env files from templates (if missing)

secrets: $(BACK_ENV)     ## Generate SECRET_KEY and write it into backend/.env
	@SECRET=$$(python3 -c "import secrets; print(secrets.token_urlsafe(50))"); \
	sed -i.bak "s|^SECRET_KEY=.*|SECRET_KEY=$$SECRET|" $(BACK_ENV) && rm -f $(BACK_ENV).bak; \
	echo "SECRET_KEY written to $(BACK_ENV)"

seed-subscription-plans: ## Seed subscription plans (usage: make seed-subscription-plans [COUNTRY=CM])
	docker compose $(DEV) exec ai_app python manage.py seed_subscription_plans --country $(or $(COUNTRY),CM)

improve-document-templates: ## Refresh document template system prompts + icons
	docker compose $(DEV) exec ai_app python manage.py improve_document_templates

seed-countries:          ## Seed supported countries (Cameroon) into the database
	docker compose $(PROD) exec ai_app python manage.py shell -c "\
from countries.models import SupportedCountry; \
cm, created = SupportedCountry.objects.get_or_create(iso_code='CM', defaults=dict( \
    short_name='CM', long_name='Cameroon', country_code='+237', \
    flag_emoji='🇨🇲', placeholder_number='6XX XXX XXX', is_active=True)); \
print(f'Cameroon pk={cm.pk} created={created}')"

setup: env secrets       ## Setup env files, generate secrets, build & run prod
	@echo "Building and starting production environment..."
	$(MAKE) prod-build
	@echo "Seeding database..."
	$(MAKE) seed-countries

# ── Call Agent ───────────────────────────────────────────────
.PHONY: agent-logs agent-shell

agent-logs:          ## Tail call agent logs
	docker compose $(DEV) logs -f call_agent

agent-shell:         ## Open a shell in the call agent container
	docker compose $(DEV) exec call_agent bash

# ── Utilities ────────────────────────────────────────────────
.PHONY: clean help

clean:               ## Remove volumes and orphan containers
	docker compose $(DEV) down -v --remove-orphans
	docker compose $(PROD) down -v --remove-orphans

help:                ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*##' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*## "}; {printf "  \033[36m%-18s\033[0m %s\n", $$1, $$2}'

.DEFAULT_GOAL := help
