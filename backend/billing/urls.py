from django.urls import path
from .views import (
    CurrentSubscriptionView,
    LexPackageListView,
    SubscriptionPlanListView,
    UserBillingPreferenceView,
)

urlpatterns = [
    path('lex-packages/', LexPackageListView.as_view(), name='lex-packages'),
    path('subscription-plans/', SubscriptionPlanListView.as_view(), name='subscription-plans'),
    path('subscription/', CurrentSubscriptionView.as_view(), name='subscription'),
    path('preferences/', UserBillingPreferenceView.as_view(), name='billing-preferences'),
]