from django.urls import path

from .views import SupportedCountryListView

urlpatterns = [
    path('', SupportedCountryListView.as_view(), name='supported-countries'),
]
