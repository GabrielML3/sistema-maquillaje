from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .auth_views import LoginJWTView, MeJWTView, RefreshJWTView
from .views import CategoriaViewSet, ProductoViewSet, VentaViewSet

router = DefaultRouter()
router.register(r'categorias', CategoriaViewSet)
router.register(r'productos', ProductoViewSet)
router.register(r'ventas', VentaViewSet)

urlpatterns = [
    path('auth/login/', LoginJWTView.as_view(), name='auth-login'),
    path('auth/refresh/', RefreshJWTView.as_view(), name='auth-refresh'),
    path('auth/me/', MeJWTView.as_view(), name='auth-me'),
    path('', include(router.urls)),
]