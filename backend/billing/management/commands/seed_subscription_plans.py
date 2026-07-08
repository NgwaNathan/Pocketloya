from decimal import Decimal

from django.core.management.base import BaseCommand, CommandError

from billing.models import SubscriptionPlan
from countries.models import SupportedCountry

# Pricing rationale (Cameroon, 1 LEX = $0.001, 2x consumption markup so our real
# cost per consumed LEX ≈ $0.0005; an included premium doc costs us ≈ $0.06).
# Worst-case cost (everything consumed) = lex_grant*0.0005 + docs*0.06, kept
# well under price_usd so every plan stays profitable even for power users.
#
#   Lite     $1.50 -> grant 1500  + 2 docs  -> worst ≈ $0.87  (≈42% margin)
#   Pro      $3.00 -> grant 3500  + 5 docs  -> worst ≈ $2.05  (≈32% margin)
#   Business $8.00 -> grant 10000 + 15 docs -> worst ≈ $5.90  (≈26% margin)
PLANS = [
    {
        'name': 'Pro Lite',
        'description': 'Light monthly plan for occasional needs.',
        'price_usd': Decimal('1.50'),
        'period_days': 30,
        'lex_grant': Decimal('1500'),
        'included_doc_quota': 2,
        'premium_docs': True,
        'premium_voices': True,
        'tag': '',
        'is_default': False,
    },
    {
        'name': 'Pro',
        'description': 'For anyone who needs the law often.',
        'price_usd': Decimal('3.00'),
        'period_days': 30,
        'lex_grant': Decimal('3500'),
        'included_doc_quota': 5,
        'premium_docs': True,
        'premium_voices': True,
        'tag': SubscriptionPlan.Tags.POPULAR,
        'is_default': True,
    },
    {
        'name': 'Business',
        'description': 'For SMEs and heavy document users.',
        'price_usd': Decimal('8.00'),
        'period_days': 30,
        'lex_grant': Decimal('10000'),
        'included_doc_quota': 15,
        'premium_docs': True,
        'premium_voices': True,
        'tag': SubscriptionPlan.Tags.BEST_VALUE,
        'is_default': False,
    },
]

# Economic constants for the profitability self-check.
_REAL_COST_PER_LEX = Decimal('0.0005')
_REAL_COST_PER_DOC = Decimal('0.06')


class Command(BaseCommand):
    help = (
        "Seed (idempotent) subscription plans for a country. Re-running updates "
        "existing plans matched by name. Prints a profitability check per plan."
    )

    def add_arguments(self, parser):
        parser.add_argument('--country', default='CM', metavar='ISO', help='Country ISO code (default: CM)')

    def handle(self, *args, **options):
        iso = options['country']
        try:
            country = SupportedCountry.objects.get(iso_code__iexact=iso)
        except SupportedCountry.DoesNotExist:
            raise CommandError(f"No SupportedCountry with iso_code={iso!r}. Seed the country first.")

        created = updated = 0
        for spec in PLANS:
            defaults = {k: v for k, v in spec.items() if k != 'name'}
            _, was_created = SubscriptionPlan.objects.update_or_create(
                country=country, name=spec['name'], defaults=defaults,
            )
            created += int(was_created)
            updated += int(not was_created)

            worst = spec['lex_grant'] * _REAL_COST_PER_LEX + spec['included_doc_quota'] * _REAL_COST_PER_DOC
            margin = (spec['price_usd'] - worst) / spec['price_usd'] * 100
            flag = self.style.SUCCESS('OK') if worst < spec['price_usd'] else self.style.ERROR('LOSS RISK')
            self.stdout.write(
                f"  {spec['name']:<10} ${spec['price_usd']} | grant {spec['lex_grant']} LEX, "
                f"{spec['included_doc_quota']} docs | worst-case cost ${worst:.2f} "
                f"({margin:.0f}% margin) [{flag}]"
            )

        self.stdout.write(self.style.SUCCESS(
            f"\n[{iso}] Done — {created} created, {updated} updated."
        ))
