from rest_framework import serializers

from billing.models import Package, SubscriptionPlan, SECTOR_CHOICES, TIER_CHOICES


class PackageSerializer(serializers.ModelSerializer):

    price = serializers.SerializerMethodField()
    currency = serializers.CharField(source='country.currency', read_only=True)

    class Meta:
        model = Package
        fields = [
            'id', 'name', 'description', 'price', 'lex', 'lex_reward',
            'currency', 'tag', 'is_default', 'is_active', 'created_at',
            'apple_product_id',
        ]

    def get_price(self, obj):
        country = self.context.get('country')
        country_billing_config = getattr(country, 'billing_config', None)
        if country and country_billing_config:
            return round(obj.price_usd * country_billing_config.fx_rate, 2)
        raise serializers.ValidationError("Country information is required to calculate price.")


class SubscriptionPlanSerializer(serializers.ModelSerializer):
    price = serializers.SerializerMethodField()
    currency = serializers.CharField(source='country.currency', read_only=True)

    class Meta:
        model = SubscriptionPlan
        fields = [
            'id', 'name', 'description', 'price', 'period_days', 'lex_grant',
            'premium_docs', 'premium_voices', 'included_doc_quota',
            'currency', 'tag', 'is_default', 'is_active', 'created_at',
            'apple_product_id',
        ]

    def get_price(self, obj):
        country = self.context.get('country')
        country_billing_config = getattr(country, 'billing_config', None)
        if country and country_billing_config:
            return round(obj.price_usd * country_billing_config.fx_rate, 2)
        raise serializers.ValidationError("Country information is required to calculate price.")


class UserSubscriptionSerializer(serializers.Serializer):
    """Current subscription status + flattened entitlements for the mobile app."""
    active = serializers.BooleanField()
    plan = serializers.CharField(allow_null=True)
    expires_at = serializers.DateTimeField(allow_null=True)
    premium_docs = serializers.BooleanField()
    premium_voices = serializers.BooleanField()
    included_doc_quota = serializers.IntegerField()
    docs_remaining = serializers.IntegerField()


class UserBillingPreferenceSerializer(serializers.Serializer):
    sector = serializers.ChoiceField(choices=SECTOR_CHOICES)
    tier = serializers.ChoiceField(choices=TIER_CHOICES)