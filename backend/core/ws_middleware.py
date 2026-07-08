from urllib.parse import parse_qs

from channels.db import database_sync_to_async
from channels.middleware import BaseMiddleware
from django.contrib.auth import get_user_model
from django.contrib.auth.models import AnonymousUser
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework_simplejwt.tokens import AccessToken

User = get_user_model()


@database_sync_to_async
def _get_user(token_string: str):
    try:
        token = AccessToken(token_string)
        return User.objects.select_related('country').get(pk=token['user_id'])
    except (InvalidToken, TokenError, User.DoesNotExist):
        return AnonymousUser()


class JWTAuthMiddleware(BaseMiddleware):
    async def __call__(self, scope, receive, send):
        if scope['type'] == 'websocket':
            qs = parse_qs(scope.get('query_string', b'').decode())
            token_list = qs.get('token', [])
            scope['user'] = await _get_user(token_list[0]) if token_list else AnonymousUser()
        return await super().__call__(scope, receive, send)
