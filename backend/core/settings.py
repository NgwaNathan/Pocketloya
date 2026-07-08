import os
from pathlib import Path
from celery.schedules import crontab
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent

SECRET_KEY = os.getenv("SECRET_KEY", "django-insecure-4#27%+1=@%92y*jy_!qy5wq**!t+cqp2uy-66wv*8@zu04ukz#")

DEBUG = os.getenv("DEBUG", "0").lower() in ("1", "true", "yes")

ALLOWED_HOSTS = os.getenv("ALLOWED_HOSTS", "localhost,127.0.0.1").split(",")

# Origins (scheme + host) allowed to send CSRF-protected POSTs — e.g. the admin
# login form. Required by Django when serving over HTTPS behind a proxy.
# Set in prod, e.g. CSRF_TRUSTED_ORIGINS=https://api.pocketloya.com,https://pocketloya.com
CSRF_TRUSTED_ORIGINS = [
    o.strip() for o in os.getenv("CSRF_TRUSTED_ORIGINS", "").split(",") if o.strip()
]

# API version — also used as the cache key version (the `:vN:` segment of every
# cache key, e.g. pl:v1:...). Bump this (e.g. "v2") to flush the entire config
# cache at once, such as when a release changes the shape of cached values.
# Stale keys from older versions are orphaned and lapse via TTL.
API_VERSION = os.getenv("API_VERSION", "v1")

# Shared cache for rarely-changing config/reference data (billing rates, LEX
# config, country multipliers, etc.). Backed by the existing Redis so an
# invalidation in one process (web) is visible to all others (Celery, beat).
# DB index 2 keeps it clear of Celery's broker/result (0).
CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.redis.RedisCache",
        "LOCATION": os.getenv("CACHE_URL", "redis://redis:6379/2"),
        "KEY_PREFIX": "pl",
        "VERSION": API_VERSION,
    }
}

# Semantic response cache (stage-2): serve a stored chat answer when a new
# question is near-identical to a previously answered one, skipping LLM
# generation (the user is still billed using the stored token counts).
RESPONSE_CACHE_ENABLED = os.getenv("RESPONSE_CACHE_ENABLED", "true").lower() in ("1", "true", "yes")
RESPONSE_CACHE_MIN_SCORE = float(os.getenv("RESPONSE_CACHE_MIN_SCORE", "0.9"))
RESPONSE_CACHE_TTL_DAYS = int(os.getenv("RESPONSE_CACHE_TTL_DAYS", "30"))

# TLS is terminated by the reverse proxy; trust its forwarded scheme so Django
# recognises requests as HTTPS (correct CSRF origin checks + secure cookies).
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")

INSTALLED_APPS = [
    'channels',
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'rest_framework',
    'corsheaders',
    'drf_spectacular',
    'django_json_widget',
    'import_export',
    'wallets',
    'countries',
    'users',
    'cases',
    'ai_app',
    'documents',
    'voices',
    'billing',
    'kunshort_payment',
    'payments',
    'dyk',
    'starters',
]

AUTH_USER_MODEL = 'users.User'

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',
    'corsheaders.middleware.CorsMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'core.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'core.wsgi.application'
ASGI_APPLICATION = 'core.asgi.application'

CHANNEL_LAYERS = {
    "default": {
        "BACKEND": "channels.layers.InMemoryChannelLayer",
    }
}

DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': BASE_DIR / 'db.sqlite3',
    }
}

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True
STATIC_URL = 'static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'
WHITENOISE_USE_FINDERS = True

MEDIA_URL = 'media/'
MEDIA_ROOT = BASE_DIR / 'media'

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ),
    'DEFAULT_SCHEMA_CLASS': 'drf_spectacular.openapi.AutoSchema',
}

SPECTACULAR_SETTINGS = {
    'TITLE': 'PoketLoya API',
    'DESCRIPTION': 'Legal assistant API for PoketLoya',
    'VERSION': '1.0.0',
    'SERVE_INCLUDE_SCHEMA': False,
    'SECURITY': [{'BearerAuth': []}],
    'COMPONENTS': {
        'securitySchemes': {
            'BearerAuth': {
                'type': 'http',
                'scheme': 'bearer',
                'bearerFormat': 'JWT',
            }
        }
    },
}

QDRANT_URL = os.getenv("QDRANT_URL", "http://localhost:6333")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
OPENAI_API_KEYS_EXTRA = os.getenv("OPENAI_API_KEYS_EXTRA", "")  # comma-separated additional keys
OPENAI_TPM_PER_KEY = int(os.getenv("OPENAI_TPM_PER_KEY", "30000"))
OPENAI_RATE_LIMIT_WAIT = int(os.getenv("OPENAI_RATE_LIMIT_WAIT", "60"))

ELEVENLABS_API_KEY = os.getenv("ELEVENLABS_API_KEY")
ELEVENLABS_DEFAULT_VOICE_ID = os.getenv("ELEVENLABS_DEFAULT_VOICE_ID", "")

LIVEKIT_URL = os.getenv("LIVEKIT_URL", "ws://livekit:7880")
LIVEKIT_API_KEY = os.getenv("LIVEKIT_API_KEY", "devkey")
LIVEKIT_API_SECRET = os.getenv("LIVEKIT_API_SECRET", "")
# Name the call-agent worker registers under and rooms dispatch to. Must match
# the agent worker's registration. Override per-environment (e.g.
# "poketloya-agent-dev") so a local dev worker doesn't compete with the prod
# worker for jobs on a shared LiveKit server.
LIVEKIT_AGENT_NAME = os.getenv("LIVEKIT_AGENT_NAME", "poketloya-agent")
# App-level admission control: maximum simultaneous voice calls to accept before
# turning new callers away gracefully. Keep this at or below the agent fleet's
# real capacity (RAM / num_idle_processes across all workers) so the LiveKit
# worker load gate is never the first thing a caller hits. 0 disables the check.
MAX_CONCURRENT_CALLS = int(os.getenv("MAX_CONCURRENT_CALLS", "4"))

AWS_ACCESS_KEY_ID = os.getenv("AWS_ACCESS_KEY_ID")
AWS_SECRET_ACCESS_KEY = os.getenv("AWS_SECRET_ACCESS_KEY")
AWS_S3_BUCKET_NAME = os.getenv("AWS_S3_BUCKET_NAME")
AWS_S3_EMBEDDINGS_BUCKET_NAME = os.getenv("AWS_S3_EMBEDDINGS_BUCKET_NAME")
AWS_S3_REGION = os.getenv("AWS_S3_REGION", "us-east-1")
AWS_S3_UPLOAD_URL_EXPIRY = int(os.getenv("AWS_S3_UPLOAD_URL_EXPIRY", "300"))
AWS_S3_READ_URL_EXPIRY = int(os.getenv("AWS_S3_READ_URL_EXPIRY", "604800"))

FIREBASE_SERVICE_ACCOUNT_JSON = os.getenv("FIREBASE_SERVICE_ACCOUNT_JSON", "")  # raw service account JSON

OTP_EXPIRY_MINUTES = int(os.getenv("OTP_EXPIRY_MINUTES", "10"))

DYK_SEND_HOUR_LOCAL = int(os.getenv("DYK_SEND_HOUR_LOCAL", "9"))  # local hour each country's users receive their daily DYK

CELERY_BROKER_URL = os.getenv("CELERY_BROKER_URL", "redis://redis:6379/0")
CELERY_RESULT_BACKEND = os.getenv("CELERY_RESULT_BACKEND", "redis://redis:6379/0")
CELERY_TASK_SERIALIZER = "json"
CELERY_RESULT_SERIALIZER = "json"
CELERY_ACCEPT_CONTENT = ["json"]
CELERY_TASK_TRACK_STARTED = True
CELERY_TASK_DEFAULT_QUEUE = "default"
CELERY_TASK_ANNOTATIONS = {
    'documents.tasks.analyse_document': {'rate_limit': '10/m'},
    'documents.tasks.generate_document': {'rate_limit': '10/m'},
    'documents.tasks.amend_document': {'rate_limit': '10/m'},
    'ai_app.tasks.generate_call_summary': {'rate_limit': '20/m'},
}
CELERY_BEAT_SCHEDULE = {
    'dyk-fanout': {
        'task': 'dyk.tasks.fanout_daily_dyk',
        'schedule': crontab(minute=0),  # check every hour, on the hour
    },
    'prune-response-cache': {
        'task': 'ai_app.tasks.prune_response_cache',
        'schedule': crontab(hour=3, minute=30),  # daily, off-peak
    'reconcile-stale-calls': {
        'task': 'ai_app.tasks.reconcile_stale_call_sessions',
        'schedule': crontab(minute='*/15'),  # finalize calls stuck without ended_at
    },
}}

WASENDER_API_KEY = os.getenv("WASENDER_API_KEY")
WASENDER_WEBHOOK_SECRET = os.getenv("WASENDER_WEBHOOK_SECRET", "")
WHATSAPP_SESSION_MESSAGE_LIMIT = int(os.getenv("WHATSAPP_SESSION_MESSAGE_LIMIT", "50"))

# ── Payment providers ─────────────────────────────────────────────────────────
PROVIDERS = {
    'MTN_CAMEROON': 'MTN_CAMEROON',
    'ORANGE_CAMEROON': 'ORANGE_CAMEROON',
    'FLUTTERWAVE': 'FLUTTERWAVE',
    'PAWAPAY': 'PAWAPAY',
}

PAWAPAY = {
    'BASE_URL': os.getenv("PAWAPAY_BASE_URL", "https://api.sandbox.pawapay.cloud"),
    'BEARER_TOKEN': os.getenv("PAWAPAY_BEARER_TOKEN", ""),
}

MTN_MOMO = {
    'BASE_URL': os.getenv("MTN_MOMO_BASE_URL", "https://sandbox.momodeveloper.mtn.com"),
    'API_USER_ID': os.getenv("MTN_MOMO_API_USER_ID", ""),
    'API_KEY': os.getenv("MTN_MOMO_API_KEY", ""),
    'SUBSCRIPTION_KEY': os.getenv("MTN_MOMO_SUBSCRIPTION_KEY", ""),
    'TARGET_ENVIRONMENT': os.getenv("MTN_MOMO_TARGET_ENVIRONMENT", "sandbox"),
    'CALLBACK_URL': os.getenv("MTN_MOMO_CALLBACK_URL", ""),
}

MTN_DISBURSEMENT = {
    'BASE_URL': os.getenv("MTN_DISBURSEMENT_BASE_URL", "https://sandbox.momodeveloper.mtn.com"),
    'API_USER_ID': os.getenv("MTN_DISBURSEMENT_API_USER_ID", ""),
    'API_KEY': os.getenv("MTN_DISBURSEMENT_API_KEY", ""),
    'SUBSCRIPTION_KEY': os.getenv("MTN_DISBURSEMENT_SUBSCRIPTION_KEY", ""),
    'TARGET_ENVIRONMENT': os.getenv("MTN_DISBURSEMENT_TARGET_ENVIRONMENT", "sandbox"),
    'CALLBACK_URL': os.getenv("MTN_DISBURSEMENT_CALLBACK_URL", ""),
}

FLUTTERWAVE_PAYMENT = {
    'SECRET_KEY': os.getenv("FLUTTERWAVE_SECRET_KEY", ""),
}

# ── Apple In-App Purchase (iOS) ────────────────────────────────────────────────
APPLE_IAP = {
    'BUNDLE_ID': os.getenv("APPLE_BUNDLE_ID", "com.pocketloya.app"),
    'APP_APPLE_ID': os.getenv("APPLE_APP_APPLE_ID", ""),  # numeric App Store id (for prod notifications)
    'ENVIRONMENT': os.getenv("APPLE_IAP_ENVIRONMENT", "sandbox"),  # sandbox | production
    'ENABLE_ONLINE_CHECKS': os.getenv("APPLE_IAP_ONLINE_CHECKS", "1").lower() in ("1", "true", "yes"),
    # Directory holding Apple root certs (*.cer, DER) from apple.com/certificateauthority
    'ROOT_CERT_DIR': os.getenv("APPLE_ROOT_CERT_DIR", str(BASE_DIR / "payments" / "apple_certs")),
    # App Store Server API credentials (used for online checks / server API calls)
    'ISSUER_ID': os.getenv("APPLE_IAP_ISSUER_ID", ""),
    'KEY_ID': os.getenv("APPLE_IAP_KEY_ID", ""),
    'PRIVATE_KEY': os.getenv("APPLE_IAP_PRIVATE_KEY", ""),
}

# ── Stripe (web) ───────────────────────────────────────────────────────────────
STRIPE_SECRET_KEY = os.getenv("STRIPE_SECRET_KEY", "")
STRIPE_PUBLISHABLE_KEY = os.getenv("STRIPE_PUBLISHABLE_KEY", "")
STRIPE_WEBHOOK_SECRET = os.getenv("STRIPE_WEBHOOK_SECRET", "")

# Public base URL of the marketing/web site (Stripe success/cancel redirects).
WEB_BASE_URL = os.getenv("WEB_BASE_URL", "http://localhost:3000")

# ── CORS (web /buy flow calls the API cross-origin) ────────────────────────────
CORS_ALLOWED_ORIGINS = [
    o.strip() for o in os.getenv("CORS_ALLOWED_ORIGINS", WEB_BASE_URL).split(",") if o.strip()
]
CORS_ALLOW_CREDENTIALS = False

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "verbose": {
            "format": "[{asctime}] {levelname} {name} — {message}",
            "style": "{",
            "datefmt": "%H:%M:%S",
        },
    },
    "handlers": {
        "console": {
            "class": "logging.StreamHandler",
            "formatter": "verbose",
        },
    },
    "loggers": {
        "ai_app": {
            "handlers": ["console"],
            "level": "DEBUG",
            "propagate": False,
        },
        "kunshort_payment": {
            "handlers": ["console"],
            "level": "DEBUG",
            "propagate": False,
        },
        "payments": {
            "handlers": ["console"],
            "level": "DEBUG",
            "propagate": False,
        },
    },
}

from datetime import timedelta

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=60),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=7),
    "ALGORITHM": "HS256",
    "SIGNING_KEY": SECRET_KEY,
    "AUTH_HEADER_TYPES": ("Bearer",),
}
