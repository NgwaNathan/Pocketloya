import logging

from django.conf import settings
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from drf_spectacular.utils import extend_schema, OpenApiResponse
from rest_framework.generics import ListAPIView
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from kunshort_payment.models import PaymentType
from wallets.services import WalletService

from .serializers import (
    AppleVerifySerializer,
    LexTopUpSerializer,
    PaymentMethodSerializer,
    StripeCheckoutSerializer,
    SubscribeSerializer,
)
from .service import initiate_lex_topup, initiate_subscription

logger = logging.getLogger(__name__)


def _resolve_wallet(user, requested_wallet_id):
    """Return (wallet, error_response). Mirrors the top-up wallet resolution."""
    wallets = WalletService.list_wallets_for_user(user_id=str(user.pk))
    if requested_wallet_id:
        wallet = wallets.filter(id=requested_wallet_id).first()
        if not wallet:
            return None, Response(
                {'detail': 'Wallet not found or does not belong to you.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
    else:
        wallet = wallets.filter(default_wallet=True).first()
        if not wallet:
            return None, Response(
                {'detail': 'No wallet found. Please contact support.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
    return wallet, None


class PaymentMethodListView(ListAPIView):
    serializer_class = PaymentMethodSerializer
    permission_classes = [IsAuthenticated]

    @extend_schema(
        responses={200: PaymentMethodSerializer(many=True)},
        summary='List active payment providers for top-ups',
        tags=['Payments'],
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    def get_queryset(self):
        return PaymentType.objects.filter(is_active=True)


class InitiateLexTopUpView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        request=LexTopUpSerializer,
        responses={
            202: OpenApiResponse(description='Payment initiated — awaiting user approval on phone'),
            400: OpenApiResponse(description='Invalid input or package not available in country'),
            502: OpenApiResponse(description='Payment provider error'),
        },
        summary='Initiate a LEX top-up via mobile money',
        tags=['Payments'],
    )
    def post(self, request):
        serializer = LexTopUpSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = request.user
        package = serializer.validated_data['package_id']
        provider = serializer.validated_data['provider']
        phone_number = serializer.validated_data['phone_number']

        # Validate the package belongs to the user's country
        if package.country != user.country:
            return Response(
                {'detail': 'Package is not available in your country.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Resolve wallet — use explicitly provided wallet_id or fall back to default
        requested_wallet_id = serializer.validated_data.get('wallet_id')
        wallets = WalletService.list_wallets_for_user(user_id=str(user.pk))

        if requested_wallet_id:
            wallet = wallets.filter(id=requested_wallet_id).first()
            if not wallet:
                return Response(
                    {'detail': 'Wallet not found or does not belong to you.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
        else:
            wallet = wallets.filter(default_wallet=True).first()
            if not wallet:
                return Response(
                    {'detail': 'No wallet found. Please contact support.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        try:
            success, message, transaction = initiate_lex_topup(
                user=user,
                package=package,
                provider=provider,
                phone_number=phone_number,
                wallet_id=wallet.id,
            )
        except ValueError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        if not success:
            return Response({'detail': message}, status=status.HTTP_502_BAD_GATEWAY)

        latest_status = transaction.statuses.order_by('-created_at').values_list('status', flat=True).first()

        return Response(
            {
                'transaction_id': str(transaction.transaction_id),
                'status': latest_status,
                'amount': transaction.amount,
                'message': message,
            },
            status=status.HTTP_202_ACCEPTED,
        )


class SubscribeView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        request=SubscribeSerializer,
        responses={
            202: OpenApiResponse(description='Payment initiated — awaiting user approval on phone'),
            400: OpenApiResponse(description='Invalid input or plan not available in country'),
            502: OpenApiResponse(description='Payment provider error'),
        },
        summary='Subscribe to / renew a plan via mobile money',
        tags=['Payments'],
    )
    def post(self, request):
        serializer = SubscribeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = request.user
        plan = serializer.validated_data['plan_id']
        provider = serializer.validated_data['provider']
        phone_number = serializer.validated_data['phone_number']

        if plan.country != user.country:
            return Response(
                {'detail': 'Plan is not available in your country.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        wallet, error = _resolve_wallet(user, serializer.validated_data.get('wallet_id'))
        if error:
            return error

        try:
            success, message, transaction = initiate_subscription(
                user=user,
                plan=plan,
                provider=provider,
                phone_number=phone_number,
                wallet_id=wallet.id,
            )
        except ValueError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        if not success:
            return Response({'detail': message}, status=status.HTTP_502_BAD_GATEWAY)

        latest_status = transaction.statuses.order_by('-created_at').values_list('status', flat=True).first()
        return Response(
            {
                'transaction_id': str(transaction.transaction_id),
                'status': latest_status,
                'amount': transaction.amount,
                'message': message,
            },
            status=status.HTTP_202_ACCEPTED,
        )


class AppleVerifyView(APIView):
    """iOS posts a StoreKit 2 signed transaction; we verify it and credit LEX."""
    permission_classes = [IsAuthenticated]

    @extend_schema(
        request=AppleVerifySerializer,
        responses={
            200: OpenApiResponse(description='Transaction verified and credited'),
            400: OpenApiResponse(description='Invalid or unmapped transaction'),
        },
        summary='Verify an Apple IAP transaction and credit the wallet',
        tags=['Payments'],
    )
    def post(self, request):
        from billing.service import get_wallet_balance
        from .apple import verify_transaction, AppleVerificationError

        serializer = AppleVerifySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            payload = verify_transaction(serializer.validated_data['transaction'], request.user)
        except AppleVerificationError as exc:
            logger.warning("Apple verify failed for user %s: %s", request.user.pk, exc)
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        return Response(
            {
                'status': 'credited',
                'product_id': payload.productId,
                'transaction_id': payload.transactionId,
                'lex_balance': get_wallet_balance(request.user),
            },
            status=status.HTTP_200_OK,
        )


@method_decorator(csrf_exempt, name='dispatch')
class AppleNotificationView(APIView):
    """App Store Server Notifications V2 webhook (renewals, refunds, revocations)."""
    permission_classes = [AllowAny]
    authentication_classes = []

    @extend_schema(summary='Apple App Store Server Notification V2 webhook', tags=['Payments'])
    def post(self, request):
        from .apple import handle_notification, AppleVerificationError

        signed_payload = request.data.get('signedPayload')
        if not signed_payload:
            return Response({'detail': 'Missing signedPayload.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            handle_notification(signed_payload)
        except AppleVerificationError as exc:
            logger.warning("Apple notification rejected: %s", exc)
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        # Always 200 once verified so Apple stops retrying.
        return Response(status=status.HTTP_200_OK)


class StripeCheckoutView(APIView):
    """Create a Stripe Checkout Session for a package/plan (web top-up)."""
    permission_classes = [IsAuthenticated]

    @extend_schema(
        request=StripeCheckoutSerializer,
        responses={200: OpenApiResponse(description='Checkout session created — redirect to checkout_url')},
        summary='Create a Stripe Checkout session',
        tags=['Payments'],
    )
    def post(self, request):
        from .stripe_service import create_checkout_session, StripeError

        serializer = StripeCheckoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = request.user
        package = serializer.validated_data.get('package_id')
        plan = serializer.validated_data.get('plan_id')

        item_country = package.country if package else plan.country
        if item_country != user.country:
            return Response(
                {'detail': 'This item is not available in your country.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        wallet, error = _resolve_wallet(user, serializer.validated_data.get('wallet_id'))
        if error:
            return error

        base = settings.WEB_BASE_URL.rstrip('/')
        try:
            session = create_checkout_session(
                user=user,
                wallet_id=wallet.id,
                package=package,
                plan=plan,
                success_url=f"{base}/buy/success?session_id={{CHECKOUT_SESSION_ID}}",
                cancel_url=f"{base}/buy?canceled=1",
            )
        except StripeError as exc:
            logger.error("Stripe checkout creation failed for user %s: %s", user.pk, exc)
            return Response({'detail': str(exc)}, status=status.HTTP_502_BAD_GATEWAY)

        return Response(
            {'session_id': session['id'], 'checkout_url': session['url']},
            status=status.HTTP_200_OK,
        )


@method_decorator(csrf_exempt, name='dispatch')
class StripeWebhookView(APIView):
    """Stripe webhook — credits the wallet on checkout.session.completed."""
    permission_classes = [AllowAny]
    authentication_classes = []

    @extend_schema(summary='Stripe webhook', tags=['Payments'])
    def post(self, request):
        from .stripe_service import handle_webhook_event, StripeError

        sig_header = request.META.get('HTTP_STRIPE_SIGNATURE', '')
        try:
            handle_webhook_event(request.body, sig_header)
        except StripeError as exc:
            logger.warning("Stripe webhook rejected: %s", exc)
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(status=status.HTTP_200_OK)
