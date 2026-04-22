"""
JWT Authentication middleware for Django Channels WebSocket connections.
"""
from urllib.parse import parse_qs
from channels.middleware import BaseMiddleware
from channels.auth import AuthMiddlewareStack
from django.contrib.auth.models import AnonymousUser
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.tokens import AccessToken
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError

User = get_user_model()


class JWTAuthMiddleware(BaseMiddleware):
    async def __call__(self, scope, receive, send):
        query_string = parse_qs(scope.get('query_string', b'').decode())
        token = query_string.get('token', [None])[0]

        scope['user'] = AnonymousUser()
        if token:
            try:
                validated = AccessToken(token)
                scope['user'] = await self._get_user(validated['user_id'])
            except (InvalidToken, TokenError):
                pass

        return await super().__call__(scope, receive, send)

    @staticmethod
    async def _get_user(user_id):
        from channels.db import database_sync_to_async
        get_user = database_sync_to_async(User.objects.get)
        try:
            return await get_user(id=user_id)
        except User.DoesNotExist:
            return AnonymousUser()


def JWTAuthMiddlewareStack(inner):
    return JWTAuthMiddleware(AuthMiddlewareStack(inner))
