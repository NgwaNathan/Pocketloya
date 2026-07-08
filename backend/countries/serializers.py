from rest_framework import serializers

from .models import SupportedCountry


class SupportedCountrySerializer(serializers.ModelSerializer):
    class Meta:
        model = SupportedCountry
        fields = [
            'id', 'short_name', 'long_name', 'country_code', 'currency',
            'iso_code', 'flag_emoji', 'placeholder_number',
        ]
