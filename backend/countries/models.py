from django.db import models


class SupportedCountry(models.Model):
    short_name = models.CharField(max_length=10, help_text="ISO 2-letter code, e.g. CM")
    long_name = models.CharField(max_length=100, help_text="Full country name, e.g. Cameroon")
    country_code = models.CharField(max_length=10, unique=True, help_text="Phone dial code, e.g. +237")
    currency = models.CharField(max_length=10, blank=True, help_text="Currency code, e.g. XAF")
    iso_code = models.CharField(max_length=5, unique=True, help_text="ISO alpha-2, e.g. CM")
    flag_emoji = models.CharField(max_length=10, blank=True)
    placeholder_number = models.CharField(
        max_length=30,
        blank=True,
        help_text="Sample number format shown in UI, e.g. 6XX XXX XXX",
    )
    timezone = models.CharField(
        max_length=50,
        default='UTC',
        help_text="IANA timezone name, e.g. 'Africa/Douala', 'America/New_York'",
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Supported Country"
        verbose_name_plural = "Supported Countries"
        ordering = ['long_name']

    def __str__(self):
        return f"{self.flag_emoji} {self.long_name} ({self.country_code})"
