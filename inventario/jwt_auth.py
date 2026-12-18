import base64
import hashlib
import hmac
import json
import secrets
import time
from datetime import timedelta

from django.conf import settings
from django.contrib.auth import get_user_model
from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed

User = get_user_model()


class JWTError(Exception):
    """Error base para validación de tokens JWT."""


class JWTExpiredError(JWTError):
    """El token JWT ha expirado."""


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b'=').decode('ascii')


def _b64url_decode(segment: str) -> bytes:
    padding = '=' * (-len(segment) % 4)
    try:
        return base64.urlsafe_b64decode((segment + padding).encode('ascii'))
    except Exception as exc:
        raise JWTError('Codificación Base64URL inválida en el token.') from exc


def _get_jwt_config():
    config = getattr(settings, 'JWT_AUTH', {})
    return {
        'ACCESS_TOKEN_LIFETIME': config.get('ACCESS_TOKEN_LIFETIME', timedelta(hours=12)),
        'REFRESH_TOKEN_LIFETIME': config.get('REFRESH_TOKEN_LIFETIME', timedelta(days=7)),
        'SIGNING_KEY': config.get('SIGNING_KEY', settings.SECRET_KEY),
    }


def _sign(signing_input: bytes, secret: str) -> str:
    digest = hmac.new(secret.encode('utf-8'), signing_input, hashlib.sha256).digest()
    return _b64url_encode(digest)


def encode_jwt(payload: dict, lifetime: timedelta) -> str:
    """Genera un token JWT estándar RFC 7519 firmado con HS256."""
    cfg = _get_jwt_config()
    now = int(time.time())

    header = {'alg': 'HS256', 'typ': 'JWT'}
    claims = {
        **payload,
        'iat': now,
        'exp': now + int(lifetime.total_seconds()),
        'jti': secrets.token_hex(16),
    }

    header_b64 = _b64url_encode(json.dumps(header, separators=(',', ':')).encode('utf-8'))
    payload_b64 = _b64url_encode(json.dumps(claims, separators=(',', ':')).encode('utf-8'))
    signing_input = f'{header_b64}.{payload_b64}'.encode('ascii')
    signature_b64 = _sign(signing_input, cfg['SIGNING_KEY'])

    return f'{header_b64}.{payload_b64}.{signature_b64}'


def decode_jwt(token: str, expected_type: str = 'access') -> dict:
    """Valida firma HS256, cabecera, expiración y tipo de un token JWT."""
    if not token or not isinstance(token, str):
        raise JWTError('Token ausente o inválido.')

    parts = token.split('.')
    if len(parts) != 3:
        raise JWTError('Estructura del token JWT inválida.')

    header_b64, payload_b64, signature_b64 = parts
    cfg = _get_jwt_config()

    signing_input = f'{header_b64}.{payload_b64}'.encode('ascii')
    expected_signature = _sign(signing_input, cfg['SIGNING_KEY'])
    if not hmac.compare_digest(expected_signature, signature_b64):
        raise JWTError('Firma del token inválida.')

    try:
        header = json.loads(_b64url_decode(header_b64).decode('utf-8'))
        payload = json.loads(_b64url_decode(payload_b64).decode('utf-8'))
    except Exception as exc:
        raise JWTError('Contenido JSON del token inválido.') from exc

    if not isinstance(header, dict) or header.get('alg') != 'HS256' or header.get('typ') != 'JWT':
        raise JWTError('Cabecera del token no soportada.')

    if not isinstance(payload, dict):
        raise JWTError('Payload del token inválido.')

    exp = payload.get('exp')
    if not isinstance(exp, (int, float)):
        raise JWTError('El token no contiene fecha de expiración válida.')

    if int(time.time()) >= exp:
        raise JWTExpiredError('El token ha expirado.')

    if expected_type and payload.get('token_type') != expected_type:
        raise JWTError('Tipo de token inválido para esta operación.')

    if not payload.get('user_id'):
        raise JWTError('El token no contiene identificador de usuario.')

    return payload


def create_tokens_for_user(user) -> dict:
    """Crea un par de tokens JWT (access y refresh) para el usuario autenticado."""
    cfg = _get_jwt_config()
    base_claims = {
        'user_id': user.pk,
        'username': user.username,
    }
    access = encode_jwt(
        {**base_claims, 'token_type': 'access'},
        cfg['ACCESS_TOKEN_LIFETIME'],
    )
    refresh = encode_jwt(
        {**base_claims, 'token_type': 'refresh'},
        cfg['REFRESH_TOKEN_LIFETIME'],
    )
    return {
        'access': access,
        'refresh': refresh,
    }


def serialize_user(user) -> dict:
    return {
        'id': user.pk,
        'username': user.username,
        'nombre': user.first_name or user.username,
        'is_staff': user.is_staff,
    }


class JWTAuthentication(BaseAuthentication):
    """Autenticación Bearer JWT para Django REST Framework."""

    keyword = 'Bearer'

    def authenticate_header(self, request):
        return f'{self.keyword} realm="api"'

    def authenticate(self, request):
        auth_header = request.headers.get('Authorization', '')
        if not auth_header:
            return None

        parts = auth_header.split()
        if len(parts) != 2 or parts[0].lower() != self.keyword.lower():
            return None

        token = parts[1].strip()
        try:
            payload = decode_jwt(token, expected_type='access')
        except JWTExpiredError as exc:
            raise AuthenticationFailed('Tu sesión ha expirado. Inicia sesión nuevamente.') from exc
        except JWTError as exc:
            raise AuthenticationFailed('Token de autenticación inválido.') from exc

        try:
            user = User.objects.get(pk=payload['user_id'], is_active=True)
        except User.DoesNotExist as exc:
            raise AuthenticationFailed('Usuario no encontrado o inactivo.') from exc

        return (user, payload)
