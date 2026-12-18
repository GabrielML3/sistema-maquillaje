from datetime import timedelta
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent


def _parse_csv_env(name, default=None):
    raw = os.environ.get(name, '')
    items = [item.strip() for item in raw.split(',') if item.strip()]
    if items:
        return items
    return list(default) if default else []


SECRET_KEY = os.environ.get(
    'DJANGO_SECRET_KEY',
    'django-insecure-tu-clave-secreta-aqui',
)

DEBUG = os.environ.get('DJANGO_DEBUG', 'True').strip().lower() in ('1', 'true', 'yes', 'si')

ALLOWED_HOSTS = _parse_csv_env(
    'DJANGO_ALLOWED_HOSTS',
    default=['*'] if DEBUG else ['localhost', '127.0.0.1'],
)

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',

    # Librerías de terceros
    'rest_framework',
    'corsheaders',

    # Apps locales
    'inventario',
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',  # Debe ir al inicio de Middleware
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'core.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'core.wsgi.application'

DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': BASE_DIR / 'db.sqlite3',
    }
}

AUTH_PASSWORD_VALIDATORS = [
    {
        'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator',
    },
]

# Configuración Regional e Idioma (Hora de Bogotá)
LANGUAGE_CODE = 'es-co'
TIME_ZONE = 'America/Bogota'
USE_I18N = True
USE_TZ = True

STATIC_URL = 'static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# Orígenes permitidos para CORS (local en desarrollo + dominios configurados en producción)
_LOCAL_CORS_ORIGINS = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5174',
    'http://localhost:4173',
    'http://127.0.0.1:4173',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
]

_ENV_CORS_ORIGINS = [
    origin.rstrip('/')
    for origin in _parse_csv_env('DJANGO_CORS_ALLOWED_ORIGINS')
]

CORS_ALLOWED_ORIGINS = list(
    dict.fromkeys((_LOCAL_CORS_ORIGINS if DEBUG else []) + _ENV_CORS_ORIGINS)
)

CORS_ALLOWED_ORIGIN_REGEXES = [
    r'^http://(localhost|127\.0\.0\.1)(:\d+)?$',
] if DEBUG else []

CORS_EXPOSE_HEADERS = ['Content-Disposition']

CSRF_TRUSTED_ORIGINS = list(
    dict.fromkeys(
        _ENV_CORS_ORIGINS
        + [
            f'https://{host}'
            for host in ALLOWED_HOSTS
            if host not in ('*', 'localhost', '127.0.0.1') and not host.startswith('.')
        ]
    )
)

if not DEBUG:
    SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True

# Configuración de Django REST Framework con autenticación JWT
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'inventario.jwt_auth.JWTAuthentication',
    ),
    'DEFAULT_PERMISSION_CLASSES': (
        'rest_framework.permissions.IsAuthenticated',
    ),
}

JWT_AUTH = {
    'ACCESS_TOKEN_LIFETIME': timedelta(hours=12),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=7),
}
