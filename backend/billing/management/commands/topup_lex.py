import re
from decimal import Decimal, InvalidOperation

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError

from billing import service as billing_service
from wallets.services import WalletTopUpService

User = get_user_model()


class Command(BaseCommand):
    help = (
        "Top up a user's default wallet with LEX credits. "
        "Identify the user by --phone or --user, and pass the LEX amount with --amount. "
        "Example: manage.py topup_lex --phone +237670000000 --amount 500"
    )

    def add_arguments(self, parser):
        parser.add_argument('--phone', help="User's phone number (any format; matched by digits).")
        parser.add_argument('--user', type=int, help="User id.")
        parser.add_argument('--amount', required=True, help="LEX amount to credit (positive number).")

    def handle(self, *args, **options):
        amount = self._parse_amount(options['amount'])
        user = self._resolve_user(options)

        try:
            wallet = billing_service._get_default_wallet(user)
        except billing_service.BillingError as exc:
            raise CommandError(str(exc))

        before = billing_service.get_wallet_balance(user)
        self.stdout.write(
            f"User: {user.pk} | {user.phone_number} | wallet={wallet.id}"
        )
        self.stdout.write(f"Balance before: {before} LEX")

        try:
            WalletTopUpService.top_up_wallet(
                user_id=str(user.pk),
                wallet_id=str(wallet.id),
                amount=amount,
            )
        except Exception as exc:
            raise CommandError(f"Top-up failed: {exc}")

        after = billing_service.get_wallet_balance(user)
        self.stdout.write(self.style.SUCCESS(
            f"Credited {amount} LEX. Balance after: {after} LEX"
        ))

    def _parse_amount(self, raw) -> Decimal:
        try:
            amount = Decimal(str(raw))
        except (InvalidOperation, ValueError):
            raise CommandError(f"Invalid --amount '{raw}'. Provide a number, e.g. 500.")
        if amount <= 0:
            raise CommandError("--amount must be greater than 0.")
        return amount

    def _resolve_user(self, options):
        if options.get('user'):
            try:
                return User.objects.get(pk=options['user'])
            except User.DoesNotExist:
                raise CommandError(f"No user with id {options['user']}.")

        phone = options.get('phone')
        if not phone:
            raise CommandError("Provide --phone <number> or --user <id>.")

        digits = re.sub(r'\D', '', phone)
        qs = User.objects.filter(phone_number__contains=digits)
        count = qs.count()
        if count == 0:
            raise CommandError(f"No user matching phone '{phone}'.")
        if count > 1:
            raise CommandError(
                f"{count} users match '{phone}' — be more specific or use --user <id>."
            )
        return qs.first()
