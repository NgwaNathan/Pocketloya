from rest_framework import serializers

from billing.models import Package, SubscriptionPlan
from kunshort_payment.models import PaymentType


class PaymentMethodSerializer(serializers.ModelSerializer):
    """Active payment providers the frontend can offer for a top-up."""

    provider = serializers.SerializerMethodField()
    logo = serializers.SerializerMethodField()

    class Meta:
        model = PaymentType
        fields = ['id', 'provider', 'name', 'short_name', 'payment_class', 'logo']

    def get_provider(self, obj):
        # 'mtn_cameroon' -> 'mtn', 'orange_cameroon' -> 'orange'
        return obj.payment_provider.split('_')[0]

    def get_logo(self, obj):
        if not obj.logo:
            return None
        request = self.context.get('request')
        url = obj.logo.url
        return request.build_absolute_uri(url) if request else url


class LexTopUpSerializer(serializers.Serializer):
    package_id = serializers.PrimaryKeyRelatedField(
        queryset=Package.objects.filter(is_active=True),
    )
    provider = serializers.ChoiceField(choices=['mtn', 'orange'])
    phone_number = serializers.CharField(max_length=20)
    wallet_id = serializers.UUIDField(required=False, help_text="Defaults to the user's primary wallet if omitted")


class SubscribeSerializer(serializers.Serializer):
    plan_id = serializers.PrimaryKeyRelatedField(
        queryset=SubscriptionPlan.objects.filter(is_active=True),
    )
    provider = serializers.ChoiceField(choices=['mtn', 'orange'])
    phone_number = serializers.CharField(max_length=20)
    wallet_id = serializers.UUIDField(required=False, help_text="Defaults to the user's primary wallet if omitted")


class AppleVerifySerializer(serializers.Serializer):
    """A StoreKit 2 signed transaction (JWS) sent by the iOS client post-purchase."""
    transaction = serializers.CharField(help_text="jwsRepresentation of the StoreKit 2 transaction")


class StripeCheckoutSerializer(serializers.Serializer):
    """Start a Stripe Checkout for either a LEX package or a subscription plan."""
    package_id = serializers.PrimaryKeyRelatedField(
        queryset=Package.objects.filter(is_active=True), required=False,
    )
    plan_id = serializers.PrimaryKeyRelatedField(
        queryset=SubscriptionPlan.objects.filter(is_active=True), required=False,
    )
    wallet_id = serializers.UUIDField(required=False, help_text="Defaults to the user's primary wallet if omitted")

    def validate(self, attrs):
        if bool(attrs.get('package_id')) == bool(attrs.get('plan_id')):
            raise serializers.ValidationError("Provide exactly one of package_id or plan_id.")
        return attrs
