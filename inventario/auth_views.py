from django.contrib.auth import authenticate, get_user_model
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .jwt_auth import (
    JWTError,
    JWTExpiredError,
    create_tokens_for_user,
    decode_jwt,
    serialize_user,
)

User = get_user_model()


class LoginJWTView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        username = str(request.data.get('username', '')).strip()
        password = str(request.data.get('password', ''))

        if not username or not password:
            return Response(
                {'error': 'Debes ingresar tu usuario y contraseña.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = authenticate(request, username=username, password=password)
        if user is None or not user.is_active:
            return Response(
                {'error': 'Usuario o contraseña incorrectos.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        user.last_login = timezone.now()
        user.save(update_fields=['last_login'])

        tokens = create_tokens_for_user(user)
        return Response(
            {
                **tokens,
                'user': serialize_user(user),
            },
            status=status.HTTP_200_OK,
        )


class RefreshJWTView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        refresh_token = str(request.data.get('refresh', '')).strip()
        if not refresh_token:
            return Response(
                {'error': 'Se requiere el token de actualización.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            payload = decode_jwt(refresh_token, expected_type='refresh')
        except JWTExpiredError:
            return Response(
                {'error': 'Tu sesión ha expirado. Inicia sesión nuevamente.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        except JWTError:
            return Response(
                {'error': 'Token de actualización inválido.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        try:
            user = User.objects.get(pk=payload['user_id'], is_active=True)
        except User.DoesNotExist:
            return Response(
                {'error': 'Usuario no encontrado o inactivo.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        tokens = create_tokens_for_user(user)
        return Response(
            {
                **tokens,
                'user': serialize_user(user),
            },
            status=status.HTTP_200_OK,
        )


class MeJWTView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(serialize_user(request.user), status=status.HTTP_200_OK)
