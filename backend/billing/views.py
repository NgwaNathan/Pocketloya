from drf_spectacular.utils import extend_schema, OpenApiResponse
from rest_framework import serializers, status
from rest_framework.generics import ListAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Package, SubscriptionPlan, UserBillingPreference, SECTOR_CHOICES, TIER_LOW
from .serializers import (
    PackageSerializer,
    SubscriptionPlanSerializer,
    UserSubscriptionSerializer,
    UserBillingPreferenceSerializer,
)
from .service import subscription_perks


class LexPackageListView(ListAPIView):
    serializer_class = PackageSerializer
    permission_classes = [IsAuthenticated]

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['country'] = self.request.user.country
        return context

    def get_queryset(self):
        user = self.request.user
        if user.country:
            return Package.objects.filter(is_active=True, country=user.country).select_related('country')
        raise serializers.ValidationError("User does not have an associated country, cannot determine available packages.")


class SubscriptionPlanListView(ListAPIView):
    """GET /api/billing/subscription-plans/ — active plans for the user's country."""
    serializer_class = SubscriptionPlanSerializer
    permission_classes = [IsAuthenticated]

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['country'] = self.request.user.country
        return context

    def get_queryset(self):
        user = self.request.user
        if user.country:
            return SubscriptionPlan.objects.filter(is_active=True, country=user.country).select_related('country')
        raise serializers.ValidationError("User has no associated country, cannot determine available plans.")


class CurrentSubscriptionView(APIView):
    """GET /api/billing/subscription/ — the user's current subscription + entitlements."""
    permission_classes = [IsAuthenticated]

    @extend_schema(responses={200: UserSubscriptionSerializer})
    def get(self, request):
        return Response(UserSubscriptionSerializer(subscription_perks(request.user)).data)


class UserBillingPreferenceView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        responses={200: UserBillingPreferenceSerializer(many=True)},
        description="Return the current tier for every sector. Sectors with no saved preference default to 'medium'.",
    )
    def get(self, request):
        user = request.user
        saved = {
            pref.sector: pref.tier
            for pref in UserBillingPreference.objects.filter(user=user)
        }
        data = [
            {"sector": sector, "tier": saved.get(sector, TIER_LOW)}
            for sector, _ in SECTOR_CHOICES
        ]
        return Response(data)

    @extend_schema(
        request=UserBillingPreferenceSerializer,
        responses={200: UserBillingPreferenceSerializer},
        description="Set the tier for a single sector. Creates or updates the preference.",
    )
    def post(self, request):
        serializer = UserBillingPreferenceSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        sector = serializer.validated_data['sector']
        tier = serializer.validated_data['tier']
        UserBillingPreference.objects.update_or_create(
            user=request.user,
            sector=sector,
            defaults={'tier': tier},
        )
        return Response({"sector": sector, "tier": tier}, status=status.HTTP_200_OK)
    