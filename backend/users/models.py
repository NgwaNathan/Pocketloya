import random
import string
from datetime import timedelta

from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin
from django.db import models
from django.utils import timezone

from .managers import UserManager

LANGUAGE_CHOICES = [('en', 'English'), ('fr', 'French')]


def _generate_referral_code():
    return ''.join(random.choices(string.ascii_uppercase + string.digits, k=8))


class User(AbstractBaseUser, PermissionsMixin):
    phone_number = models.CharField(max_length=20, unique=True)
    name = models.CharField(max_length=100, blank=True)
    country = models.ForeignKey(
        'countries.SupportedCountry',
        on_delete=models.PROTECT,
        related_name='users',
        null=True,
        blank=True,
    )
    referral_code = models.CharField(max_length=20, unique=True, default=_generate_referral_code)
    referred_by = models.ForeignKey(
        'self',
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='referrals',
    )
    preferred_voice = models.ForeignKey(
        'voices.Voice',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='preferred_by_users',
    )
    language_preference = models.CharField(max_length=5, choices=LANGUAGE_CHOICES, default='en')
    citation_preference = models.BooleanField(default=True)
    notifications_enabled = models.BooleanField(default=True)
    voice_autoplay = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    objects = UserManager()

    USERNAME_FIELD = 'phone_number'
    REQUIRED_FIELDS = []

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.phone_number


class OTP(models.Model):
    phone_number = models.CharField(max_length=20)
    code = models.CharField(max_length=6)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    is_used = models.BooleanField(default=False)

    class Meta:
        ordering = ['-created_at']

    def is_valid(self):
        return not self.is_used and timezone.now() < self.expires_at

    @classmethod
    def create_for(cls, phone_number, expiry_minutes=10):
        code = ''.join(random.choices(string.digits, k=6))
        return cls.objects.create(
            phone_number=phone_number,
            code=code,
            expires_at=timezone.now() + timedelta(minutes=expiry_minutes),
        )


class UserProfile(models.Model):
    """
    Extended profile data used to personalise daily legal facts
    and tailor the AI assistant's responses.
    """
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    life_situations = models.JSONField(
        default=list, blank=True,
        help_text='e.g. ["business_owner","landlord","tenant","employee"]',
    )
    legal_interests = models.JSONField(
        default=list, blank=True,
        help_text='e.g. ["property","employment","family","criminal"]',
    )
    occupation = models.CharField(max_length=60, blank=True)
    additional_info = models.TextField(blank=True, help_text='Anything else the user wants us to know')
    profile_completed = models.BooleanField(default=False)
    # Cached profile embedding. Persisted so we only re-embed when the "about me"
    # content actually changes — not on every login / DYK delivery / starters fetch.
    profile_embedding = models.JSONField(null=True, blank=True, editable=False)
    embedding_hash = models.CharField(max_length=64, blank=True, default='', editable=False)
    embedding_updated_at = models.DateTimeField(null=True, blank=True, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def get_profile_text(self) -> str:
        parts = []
        if self.life_situations:
            parts.append("Life situations: " + ", ".join(self.life_situations))
        if self.legal_interests:
            parts.append("Legal interests: " + ", ".join(self.legal_interests))
        if self.occupation:
            parts.append(f"Occupation: {self.occupation}")
        if self.additional_info:
            parts.append(self.additional_info)
        return ". ".join(parts) if parts else "general legal user"

    def get_profile_hash(self) -> str:
        """Stable hash of the embeddable profile text — changes only when 'about me' changes."""
        import hashlib
        return hashlib.sha256(self.get_profile_text().encode('utf-8')).hexdigest()

    def embedding_is_current(self) -> bool:
        """True when a cached vector exists and matches the current profile content."""
        return bool(self.profile_embedding) and self.embedding_hash == self.get_profile_hash()

    def __str__(self):
        return f'Profile of {self.user}'


class DeviceToken(models.Model):
    """
    FCM registration token for a single device/app install.
    country is denormalized from user.country at save time so notification
    fan-out tasks can filter by country without joining through User.
    token is globally unique (not per-user) since FCM may reassign the same
    token to a different account on the same device after logout/login.
    """
    PLATFORM_CHOICES = [('android', 'Android'), ('ios', 'iOS')]

    user       = models.ForeignKey(User, on_delete=models.CASCADE, related_name='device_tokens')
    token      = models.CharField(max_length=255, unique=True)
    platform   = models.CharField(max_length=10, choices=PLATFORM_CHOICES)
    country    = models.ForeignKey(
        'countries.SupportedCountry',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='device_tokens',
    )
    is_active  = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-updated_at']
        indexes = [models.Index(fields=['country', 'is_active'])]

    def save(self, *args, **kwargs):
        self.country = self.user.country
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.user} — {self.platform} ({self.country or 'no country'})"


class SystemSettings(models.Model):
    """Singleton model for admin-configurable platform settings."""
    initial_wallet_credits = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default='100.00',
        help_text="Credits credited to a new user's wallet upon registration",
    )
    referrer_wallet_credits = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default='50.00',
        help_text="Credits credited to the referrer's wallet when a new user registers with their referral code",
    )
    billing_unit = models.CharField(
        max_length=3,
        default='LEX',
        help_text="Currency code used for billing and wallet transactions",
    )
    max_call_seconds = models.PositiveIntegerField(
        default=600,
        help_text=(
            "Maximum duration of a voice call, in seconds. The agent ends the "
            "call once this is reached. Set to 0 for no limit."
        ),
    )
    call_warning_seconds = models.PositiveIntegerField(
        default=30,
        help_text=(
            "How many seconds before the maximum call duration the agent warns "
            "the user that the call is about to end. Set to 0 to skip the warning."
        ),
    )

    class Meta:
        verbose_name = "System Settings"
        verbose_name_plural = "System Settings"

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    @classmethod
    def get(cls):
        from core.cache_keys import UserCacheKeys
        from core.config_cache import get_cached

        def _load():
            obj, _ = cls.objects.get_or_create(pk=1)
            return obj
        return get_cached(UserCacheKeys.SYSTEM_SETTINGS, _load)

    def __str__(self):
        return "System Settings"
