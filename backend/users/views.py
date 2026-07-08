from django.conf import settings as django_settings
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from .models import DeviceToken, OTP, User, UserProfile
from .otp_senders import send_otp_sms
from .constants import LIFE_SITUATIONS, LEGAL_INTERESTS, OCCUPATIONS
from .serializers import (
    DeviceTokenSerializer, OTPRequestSerializer, OTPVerifySerializer,
    UserProfilePatchSerializer, UserSerializer, UserProfileSerializer,
)

OTP_EXPIRY_MINUTES = getattr(django_settings, 'OTP_EXPIRY_MINUTES', 10)


class OTPRequestView(APIView):
    """
    POST /api/auth/otp/request/
    Body: { "country_id": 1, "phone_number": "237XXXXXXXXX" }
    """

    @extend_schema(request=OTPRequestSerializer)
    def post(self, request):
        s = OTPRequestSerializer(data=request.data)
        s.is_valid(raise_exception=True)

        phone = s.validated_data['phone_number']
        otp = OTP.create_for(phone, OTP_EXPIRY_MINUTES)
        send_otp_sms(phone, otp.code)

        return Response({"detail": "OTP sent."}, status=status.HTTP_200_OK)


class OTPVerifyView(APIView):
    """
    POST /api/auth/otp/verify/
    Body: { "country_id": 1, "phone_number": "237XXXXXXXXX", "code": "123456", "referral_code": "ABCD1234" }
    Returns JWT tokens + user profile.
    """

    @extend_schema(request=OTPVerifySerializer)
    def post(self, request):
        s = OTPVerifySerializer(data=request.data)
        s.is_valid(raise_exception=True)

        phone = s.validated_data['phone_number']
        code = s.validated_data['code']
        country = s.validated_data['country_id']
        referral_code = s.validated_data.get('referral_code', '').strip()

        otp = (
            OTP.objects
            .filter(phone_number=phone, code=code, is_used=False)
            .order_by('-created_at')
            .first()
        )
        if not otp or not otp.is_valid():
            return Response(
                {"detail": "Invalid or expired OTP."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        otp.is_used = True
        otp.save(update_fields=['is_used'])

        user, created = User.objects.get_or_create(
            phone_number=phone,
            defaults={'country': country},
        )

        if created and referral_code:
            referrer = User.objects.filter(referral_code=referral_code).first()
            if referrer and referrer.pk != user.pk:
                user.referred_by = referrer
                user.save(update_fields=['referred_by'])

        refresh = RefreshToken.for_user(user)
        return Response({
            "access": str(refresh.access_token),
            "refresh": str(refresh),
            "new_user": created,
            "user": UserSerializer(user).data,
        })


class UserProfileView(APIView):
    """
    GET   /api/auth/profile/  — retrieve full user profile
    PATCH /api/auth/profile/  — update name, language_preference, citation_preference,
                                notifications_enabled, and/or voice_autoplay
    DELETE /api/auth/profile/ — delete the account (purge personal data, anonymise)
    Requires: Authorization: Bearer <access_token>
    """

    def get_permissions(self):
        from rest_framework.permissions import IsAuthenticated
        return [IsAuthenticated()]

    def get(self, request):
        user = request.user
        return Response(UserSerializer(user).data)

    @extend_schema(request=UserProfilePatchSerializer)
    def patch(self, request):
        s = UserProfilePatchSerializer(data=request.data)
        s.is_valid(raise_exception=True)

        user = request.user
        updated = []
        for field, value in s.validated_data.items():
            setattr(user, field, value)
            updated.append(field)
        if updated:
            user.save(update_fields=updated)
        return Response(UserSerializer(user).data)

    @extend_schema(responses={204: None}, summary="Delete the authenticated user's account")
    def delete(self, request):
        """
        Delete the user's account: removes personal content (chats, cloned
        voices, device tokens, profile) and anonymises the account record.

        The user row itself is retained in an anonymised, deactivated state
        because financial records (billing/wallet) reference it with PROTECT —
        but all personal data is removed and the phone number is freed so it
        can register again as a fresh account.
        """
        from django.db import transaction
        from ai_app.models import ChatSession

        user = request.user
        with transaction.atomic():
            # Personal content (cascades to messages, calls, transcripts).
            ChatSession.objects.filter(user=user).delete()
            user.device_tokens.all().delete()
            user.voices.all().delete()
            UserProfile.objects.filter(user=user).delete()

            # Anonymise + disable the account. Free the phone for re-registration.
            user.is_active = False
            user.name = ''
            user.phone_number = f"deleted_{user.pk}"
            user.preferred_voice = None
            user.notifications_enabled = False
            user.set_unusable_password()
            user.save()

        return Response(status=status.HTTP_204_NO_CONTENT)


class UserAboutView(APIView):
    """
    GET  /api/auth/profile/about/ — retrieve user profile + available choices
    PUT  /api/auth/profile/about/ — update user profile
    """

    def get_permissions(self):
        from rest_framework.permissions import IsAuthenticated
        return [IsAuthenticated()]

    def get(self, request):
        profile, _ = UserProfile.objects.get_or_create(user=request.user)
        return Response({
            'profile': UserProfileSerializer(profile).data,
            'choices': {
                'life_situations': LIFE_SITUATIONS,
                'legal_interests': LEGAL_INTERESTS,
                'occupations': OCCUPATIONS,
            },
        })

    @extend_schema(request=UserProfileSerializer)
    def put(self, request):
        profile, _ = UserProfile.objects.get_or_create(user=request.user)
        s = UserProfileSerializer(profile, data=request.data, partial=True)
        s.is_valid(raise_exception=True)
        s.save(profile_completed=True)
        return Response(UserProfileSerializer(profile).data)


class DeviceTokenView(APIView):
    """
    POST   /api/auth/device-token/  — register/refresh this device's FCM token
    DELETE /api/auth/device-token/  — deactivate this device's FCM token (call on logout)
    Body (both): { "token": "<fcm-token>", "platform": "android" | "ios" }
    Requires: Authorization: Bearer <access_token>
    """

    def get_permissions(self):
        from rest_framework.permissions import IsAuthenticated
        return [IsAuthenticated()]

    @extend_schema(request=DeviceTokenSerializer)
    def post(self, request):
        s = DeviceTokenSerializer(data=request.data)
        s.is_valid(raise_exception=True)

        DeviceToken.objects.update_or_create(
            token=s.validated_data['token'],
            defaults={
                'user': request.user,
                'platform': s.validated_data['platform'],
                'is_active': True,
            },
        )
        return Response(status=status.HTTP_204_NO_CONTENT)

    @extend_schema(request=DeviceTokenSerializer)
    def delete(self, request):
        s = DeviceTokenSerializer(data=request.data)
        s.is_valid(raise_exception=True)

        DeviceToken.objects.filter(
            token=s.validated_data['token'], user=request.user,
        ).update(is_active=False)
        return Response(status=status.HTTP_204_NO_CONTENT)
