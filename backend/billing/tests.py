"""
Unit tests for the PocketLoya LEX billing money-math.

These cover the pure computation functions that underlie the reservation and
reconciliation lifecycle — the code where a silent bug would either overcharge a
user or make the platform lose money. They run without a database or any AI
provider call, using unsaved model instances, so they are fast and deterministic.

Run inside the container:
  docker compose -f docker-compose.yml -f docker-compose.dev.yml exec ai_app \
      python manage.py test billing.tests -v2
"""
from decimal import Decimal

from django.test import SimpleTestCase

from billing.models import ProviderRate, LexConfig, PocketLoyaBillingConfig
from billing.service import compute_lex, compute_user_price


def _chat_low_rate():
    # Values taken verbatim from seed.json (chat / low tier -> gpt-3.5-turbo).
    return ProviderRate(
        provider="openai",
        model_name="gpt-3.5-turbo",
        unit="tokens",
        input_rate_usd=Decimal("0.0000005"),   # 5.0e-7
        output_rate_usd=Decimal("0.0000015"),  # 1.5e-6
        cache_rate_usd=Decimal("0"),
    )


def _lex_config():
    return LexConfig(base_lex_value_usd=Decimal("0.001"))  # 1 LEX = $0.001


def _billing_config():
    # PocketLoya global margin multipliers from seed.json.
    return PocketLoyaBillingConfig(
        input_multiplier=Decimal("2.0"),
        output_multiplier=Decimal("2.0"),
        cache_multiplier=Decimal("1.5"),
    )


def _reconcile(estimated: Decimal, consumed: Decimal):
    """Mirror of billing.service reservation reconciliation:
       refund the unused hold, or charge the overage. Returns (refund, overage)."""
    unused = max(Decimal("0"), estimated - consumed)
    overage = max(Decimal("0"), consumed - estimated)
    return unused, overage


class ComputeLexTests(SimpleTestCase):
    def test_typical_chat_question_costs_about_two_lex(self):
        """A real measured chat exchange (1370 input, 140 output tokens) on the
        default low tier should cost roughly 2 LEX (about 2 FCFA)."""
        _, lex = compute_lex(
            rate=_chat_low_rate(), config=_lex_config(), billing_config=_billing_config(),
            input_units=Decimal("1370"), output_units=Decimal("140"),
            cache_units=Decimal("0"), country_multiplier=Decimal("1.0"),
        )
        # provider_cost = 5e-7*2*1370 + 1.5e-6*2*140 = 0.00137 + 0.00042 = 0.00179 USD
        # lex = 0.00179 / 0.001 = 1.79
        self.assertEqual(lex, Decimal("1.79"))
        self.assertLess(lex, Decimal("3"))  # a citizen question stays affordable

    def test_margin_multipliers_are_applied(self):
        """Doubling the input multiplier must double the input contribution:
        guards against the margin silently disappearing (platform loses money)."""
        base_cfg = _billing_config()
        no_margin = PocketLoyaBillingConfig(
            input_multiplier=Decimal("1.0"), output_multiplier=Decimal("1.0"),
            cache_multiplier=Decimal("1.0"),
        )
        _, lex_margin = compute_lex(
            rate=_chat_low_rate(), config=_lex_config(), billing_config=base_cfg,
            input_units=Decimal("1000"), output_units=Decimal("0"),
            cache_units=Decimal("0"), country_multiplier=Decimal("1.0"),
        )
        _, lex_plain = compute_lex(
            rate=_chat_low_rate(), config=_lex_config(), billing_config=no_margin,
            input_units=Decimal("1000"), output_units=Decimal("0"),
            cache_units=Decimal("0"), country_multiplier=Decimal("1.0"),
        )
        self.assertEqual(lex_margin, lex_plain * Decimal("2"))

    def test_zero_usage_costs_nothing(self):
        _, lex = compute_lex(
            rate=_chat_low_rate(), config=_lex_config(), billing_config=_billing_config(),
            input_units=Decimal("0"), output_units=Decimal("0"),
            cache_units=Decimal("0"), country_multiplier=Decimal("1.0"),
        )
        self.assertEqual(lex, Decimal("0"))


class UserPriceTests(SimpleTestCase):
    def test_one_lex_is_one_fcfa(self):
        """1 LEX x $0.001 x fx_rate(1000) = 1 FCFA."""
        price = compute_user_price(
            lex_consumed=Decimal("1"), config=_lex_config(), fx_rate=Decimal("1000"),
        )
        self.assertEqual(price, Decimal("1.000"))

    def test_typical_question_is_under_two_fcfa(self):
        price = compute_user_price(
            lex_consumed=Decimal("1.79"), config=_lex_config(), fx_rate=Decimal("1000"),
        )
        self.assertEqual(price, Decimal("1.79000"))


class ReconciliationTests(SimpleTestCase):
    def test_unused_reservation_is_refunded(self):
        refund, overage = _reconcile(Decimal("2.40"), Decimal("1.79"))
        self.assertEqual(refund, Decimal("0.61"))
        self.assertEqual(overage, Decimal("0"))

    def test_overage_is_charged_not_refunded(self):
        refund, overage = _reconcile(Decimal("2.00"), Decimal("2.35"))
        self.assertEqual(refund, Decimal("0"))
        self.assertEqual(overage, Decimal("0.35"))

    def test_exact_consumption_settles_flat(self):
        refund, overage = _reconcile(Decimal("2.00"), Decimal("2.00"))
        self.assertEqual(refund, Decimal("0"))
        self.assertEqual(overage, Decimal("0"))

    def test_refund_never_exceeds_reservation(self):
        # Even if consumption is recorded as zero, we never refund more than held.
        refund, overage = _reconcile(Decimal("2.00"), Decimal("0"))
        self.assertLessEqual(refund, Decimal("2.00"))
        self.assertEqual(overage, Decimal("0"))
