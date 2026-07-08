from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from . import views

urlpatterns = [
    path('otp/request/', views.OTPRequestView.as_view()),
    path('otp/verify/', views.OTPVerifyView.as_view()),
    path('profile/', views.UserProfileView.as_view()),
    path('profile/about/', views.UserAboutView.as_view()),
    path('device-token/', views.DeviceTokenView.as_view()),
    path('token/refresh/', TokenRefreshView.as_view()),
]
