"""
Tests for the shared payment-crediting sink and the mobile-money adapter.

These lock in the cross-rail invariants the new Apple/Stripe/MoMo flows depend
on: every successful payment credits the wallet exactly once, keyed on
(source, external_ref), and records the package purchase / activates the plan.
"""
from decimal import Decimal
from types import SimpleNamespace
from unittest.mock import patch

from django.test import TestCase

from billing.models import (
    ExternalPurchase,
    Package,
    SubscriptionPlan,
    UserPackagePurchase,
    UserSubscription,
)
from billing.service import credit_purchase
from countries.models import SupportedCountry
from users.models import User


class CreditPurchaseTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.country = SupportedCountry.objects.create(
            short_name="CM", long_name="Cameroon", country_code="+237",
            currency="XAF", iso_code="CM",
        )
        cls.user = User.objects.create(phone_number="+237600000001", country=cls.country)
        cls.package = Package.objects.create(
            country=cls.country, name="100 LEX", price_usd=Decimal("1.00"),
            lex=Decimal("100"), lex_reward=Decimal("10"),
        )
        cls.plan = SubscriptionPlan.objects.create(
            country=cls.country, name="Pro", price_usd=Decimal("5.00"),
            period_days=30, lex_grant=Decimal("500"),
        )

    @patch("billing.service.WalletTopUpService.top_up_wallet")
    def test_package_credit_is_idempotent(self, mock_topup):
        kwargs = dict(
            user_id=self.user.pk, wallet_id="wallet-1", lex_amount=Decimal("110"),
            source="stripe", external_ref="sess_123",
            amount_paid=Decimal("1.00"), package_id=self.package.pk,
        )
        rec1, created1 = credit_purchase(**kwargs)
        rec2, created2 = credit_purchase(**kwargs)

        self.assertTrue(created1)
        self.assertFalse(created2)
        self.assertEqual(rec1.pk, rec2.pk)
        # Wallet credited exactly once despite two deliveries.
        self.assertEqual(mock_topup.call_count, 1)
        self.assertEqual(
            ExternalPurchase.objects.filter(source="stripe", external_ref="sess_123").count(), 1
        )
        self.assertEqual(UserPackagePurchase.objects.filter(user=self.user).count(), 1)

    @patch("billing.service.WalletTopUpService.top_up_wallet")
    def test_plan_credit_activates_subscription(self, _mock_topup):
        credit_purchase(
            user_id=self.user.pk, wallet_id="wallet-1", lex_amount=Decimal("500"),
            source="apple", external_ref="txn_777",
            original_transaction_id="orig_777", amount_paid=Decimal("5.00"),
            plan_id=self.plan.pk,
        )
        sub = UserSubscription.objects.get(user=self.user)
        self.assertEqual(sub.status, UserSubscription.STATUS_ACTIVE)
        self.assertEqual(sub.plan_id, self.plan.pk)
        ext = ExternalPurchase.objects.get(source="apple", external_ref="txn_777")
        self.assertEqual(ext.original_transaction_id, "orig_777")

    @patch("billing.service.WalletTopUpService.top_up_wallet")
    def test_momo_signal_adapter(self, _mock_topup):
        from payments.signals import on_payment_succeeded

        tx = SimpleNamespace(
            user_id=self.user.pk,
            transaction_id="momo-abc",
            amount=Decimal("1.00"),
            payment_detail={
                "wallet_id": "wallet-1",
                "lex_amount": "110",
                "package_id": str(self.package.pk),
            },
        )
        on_payment_succeeded(sender=None, transaction=tx)
        on_payment_succeeded(sender=None, transaction=tx)  # retry → no double credit

        self.assertEqual(
            ExternalPurchase.objects.filter(source="momo", external_ref="momo-abc").count(), 1
        )
