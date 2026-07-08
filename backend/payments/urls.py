from django.urls import path

from .views import (
    AppleNotificationView,
    AppleVerifyView,
    InitiateLexTopUpView,
    PaymentMethodListView,
    StripeCheckoutView,
    StripeWebhookView,
    SubscribeView,
)

urlpatterns = [
    path('methods/', PaymentMethodListView.as_view(), name='payment-methods'),
    path('topup/', InitiateLexTopUpView.as_view(), name='lex-topup'),
    path('subscribe/', SubscribeView.as_view(), name='subscribe'),
    # Apple In-App Purchase (iOS)
    path('apple/verify/', AppleVerifyView.as_view(), name='apple-verify'),
    path('apple/notifications/', AppleNotificationView.as_view(), name='apple-notifications'),
    # Stripe (web)
    path('stripe/checkout/', StripeCheckoutView.as_view(), name='stripe-checkout'),
    path('stripe/webhook/', StripeWebhookView.as_view(), name='stripe-webhook'),
]
