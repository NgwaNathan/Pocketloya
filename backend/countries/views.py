from drf_spectacular.utils import extend_schema
from rest_framework.generics import ListAPIView
from rest_framework.permissions import AllowAny

from .models import SupportedCountry
from .serializers import SupportedCountrySerializer


class SupportedCountryListView(ListAPIView):
    """Public list of active supported countries (used by the web top-up flow)."""
    serializer_class = SupportedCountrySerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        return SupportedCountry.objects.filter(is_active=True)

    @extend_schema(summary='List active supported countries', tags=['Countries'])
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)
