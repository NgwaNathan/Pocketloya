from rest_framework import serializers

from countries.models import SupportedCountry
from .constants import LIFE_SITUATION_VALUES, LEGAL_INTEREST_VALUES, OCCUPATION_VALUES
from .models import DeviceToken, UserProfile


def _active_countries():
    return SupportedCountry.objects.filter(is_active=True)


def _normalize_phone(phone: str, country: SupportedCountry) -> str:
    """Normalize to E.164 digits without '+': e.g. '+237670810490' or '670810490' → '237670810490'."""
    dial_digits = country.country_code.lstrip('+')
    phone = phone.strip().lstrip('+')
    if not phone.startswith(dial_digits):
        phone = dial_digits + phone
    return phone


class OTPRequestSerializer(serializers.Serializer):
    country_id = serializers.PrimaryKeyRelatedField(queryset=_active_countries())
    phone_number = serializers.CharField(max_length=20)

    def validate(self, data):
        data['phone_number'] = _normalize_phone(data['phone_number'], data['country_id'])
        return data


class OTPVerifySerializer(serializers.Serializer):
    country_id = serializers.PrimaryKeyRelatedField(queryset=_active_countries())
    phone_number = serializers.CharField(max_length=20)
    code = serializers.CharField(min_length=6, max_length=6)
    referral_code = serializers.CharField(max_length=20, required=False, allow_blank=True)

    def validate(self, data):
        data['phone_number'] = _normalize_phone(data['phone_number'], data['country_id'])
        return data


class UserProfilePatchSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=100, required=False)
    language_preference = serializers.ChoiceField(
        choices=[('en', 'English'), ('fr', 'French')],
        required=False,
    )
    citation_preference = serializers.BooleanField(required=False)
    notifications_enabled = serializers.BooleanField(required=False)
    voice_autoplay = serializers.BooleanField(required=False)


class UserSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    phone_number = serializers.CharField()
    name = serializers.CharField()
    referral_code = serializers.CharField()
    language_preference = serializers.CharField()
    citation_preference = serializers.BooleanField()
    notifications_enabled = serializers.BooleanField()
    voice_autoplay = serializers.BooleanField()
    country_code = serializers.SerializerMethodField()
    country_name = serializers.SerializerMethodField()
    lex_balance = serializers.SerializerMethodField()

    def get_country_code(self, obj):
        return obj.country.country_code if obj.country else None

    def get_country_name(self, obj):
        return obj.country.long_name if obj.country else None

    def get_lex_balance(self, obj):
        from billing.service import get_wallet_balance
        return float(get_wallet_balance(obj))


LIFE_SITUATION_CHOICES = LIFE_SITUATION_VALUES
LEGAL_INTEREST_CHOICES = LEGAL_INTEREST_VALUES
OCCUPATION_CHOICES     = OCCUPATION_VALUES


class UserProfileSerializer(serializers.ModelSerializer):
    life_situations = serializers.ListField(child=serializers.ChoiceField(choices=LIFE_SITUATION_CHOICES), required=False)
    legal_interests = serializers.ListField(child=serializers.ChoiceField(choices=LEGAL_INTEREST_CHOICES), required=False)
    occupation = serializers.ChoiceField(choices=OCCUPATION_CHOICES, required=False, allow_blank=True)

    class Meta:
        model = UserProfile
        fields = ['life_situations', 'legal_interests', 'occupation', 'additional_info', 'profile_completed']
        read_only_fields = ['profile_completed']


class DeviceTokenSerializer(serializers.Serializer):
    token = serializers.CharField(max_length=255)
    platform = serializers.ChoiceField(choices=DeviceToken.PLATFORM_CHOICES)
