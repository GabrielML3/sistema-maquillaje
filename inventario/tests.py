from datetime import timedelta
from decimal import Decimal
from io import BytesIO

import openpyxl
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from .jwt_auth import encode_jwt
from .models import Categoria, DetalleVenta, Producto, Venta

User = get_user_model()


class JWTAuthTests(APITestCase):
    def test_endpoints_protegidos_requieren_jwt(self):
        for url in (
            '/api/auth/me/',
            '/api/categorias/',
            '/api/productos/',
            '/api/ventas/',
            '/api/ventas/resumen/',
        ):
            res = self.client.get(url)
            self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED, msg=f'Falló en {url}')

    def test_login_validaciones_y_credenciales(self):
        # Campos vacíos
        res_empty = self.client.post('/api/auth/login/', {'username': '', 'password': ''}, format='json')
        self.assertEqual(res_empty.status_code, status.HTTP_400_BAD_REQUEST)

        # Clave incorrecta
        res_bad = self.client.post(
            '/api/auth/login/',
            {'username': 'Maira', 'password': 'wrong'},
            format='json',
        )
        self.assertEqual(res_bad.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertIn('error', res_bad.data)

        # Credenciales válidas (Maira / 030102)
        res_ok = self.client.post(
            '/api/auth/login/',
            {'username': 'Maira', 'password': '030102'},
            format='json',
        )
        self.assertEqual(res_ok.status_code, status.HTTP_200_OK)
        self.assertIn('access', res_ok.data)
        self.assertIn('refresh', res_ok.data)
        self.assertEqual(len(res_ok.data['access'].split('.')), 3)
        self.assertEqual(res_ok.data['user']['username'], 'Maira')

        access = res_ok.data['access']
        refresh = res_ok.data['refresh']

        # Acceso autorizado a /api/auth/me/
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access}')
        res_me = self.client.get('/api/auth/me/')
        self.assertEqual(res_me.status_code, status.HTTP_200_OK)
        self.assertEqual(res_me.data['username'], 'Maira')

        # Refresh token no puede usarse como access token
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {refresh}')
        res_wrong_type = self.client.get('/api/auth/me/')
        self.assertEqual(res_wrong_type.status_code, status.HTTP_401_UNAUTHORIZED)

        # Token con firma alterada debe rechazarse
        parts = access.split('.')
        tampered = f'{parts[0]}.{parts[1]}.firma_alterada'
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {tampered}')
        res_tampered = self.client.get('/api/auth/me/')
        self.assertEqual(res_tampered.status_code, status.HTTP_401_UNAUTHORIZED)

        # Token expirado debe rechazarse
        user = User.objects.get(username='Maira')
        expired = encode_jwt(
            {'user_id': user.pk, 'username': user.username, 'token_type': 'access'},
            timedelta(seconds=-10),
        )
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {expired}')
        res_expired = self.client.get('/api/auth/me/')
        self.assertEqual(res_expired.status_code, status.HTTP_401_UNAUTHORIZED)

        # Refrescar token devuelve nuevo access válido
        self.client.credentials()
        res_ref = self.client.post('/api/auth/refresh/', {'refresh': refresh}, format='json')
        self.assertEqual(res_ref.status_code, status.HTTP_200_OK)
        self.assertIn('access', res_ref.data)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res_ref.data['access']}")
        res_me_2 = self.client.get('/api/auth/me/')
        self.assertEqual(res_me_2.status_code, status.HTTP_200_OK)


class InventarioAPITests(APITestCase):
    def setUp(self):
        res_login = self.client.post(
            '/api/auth/login/',
            {'username': 'Maira', 'password': '030102'},
            format='json',
        )
        self.assertEqual(res_login.status_code, status.HTTP_200_OK)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res_login.data['access']}")

        self.cat_labios = Categoria.objects.create(nombre='Labios')
        self.cat_rostro = Categoria.objects.create(nombre='Rostro')
        self.prod_labial = Producto.objects.create(
            nombre='Labial Matte',
            marca='Ruby Rose',
            categoria=self.cat_labios,
            tono_color='Rojo',
            codigo_barras='770001',
            precio_costo=Decimal('10000.00'),
            precio_venta=Decimal('18000.00'),
            stock=5,
            stock_minimo=2,
        )
        self.prod_base = Producto.objects.create(
            nombre='Base Fit Me',
            marca='Maybelline',
            categoria=self.cat_rostro,
            tono_color='220 Beige',
            codigo_barras='',
            precio_costo=Decimal('20000.00'),
            precio_venta=Decimal('35000.00'),
            stock=2,
            stock_minimo=3,
        )

    def test_categorias_crud_y_proteccion(self):
        # Crear categoría y verificar duplicado case-insensitive
        res = self.client.post('/api/categorias/', {'nombre': '  Ojos  '}, format='json')
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        cat_ojos_id = res.data['id']
        self.assertEqual(res.data['nombre'], 'Ojos')

        res_dup = self.client.post('/api/categorias/', {'nombre': 'ojos'}, format='json')
        self.assertEqual(res_dup.status_code, status.HTTP_400_BAD_REQUEST)

        # Eliminar categoría con productos asociados debe devolver 400 (no 500)
        res_del_prot = self.client.delete(f'/api/categorias/{self.cat_labios.id}/')
        self.assertEqual(res_del_prot.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('error', res_del_prot.data)

        # Eliminar categoría vacía debe funcionar
        res_del_ok = self.client.delete(f'/api/categorias/{cat_ojos_id}/')
        self.assertEqual(res_del_ok.status_code, status.HTTP_204_NO_CONTENT)

    def test_productos_multiples_sin_codigo_barras_y_validaciones(self):
        # Guardar "" debe normalizarse a None y permitir múltiples productos sin código
        self.prod_base.refresh_from_db()
        self.assertIsNone(self.prod_base.codigo_barras)

        payload = {
            'nombre': 'Polvo Compacto',
            'marca': 'Vogue',
            'categoria': self.cat_rostro.id,
            'tono_color': 'Natural',
            'codigo_barras': '',
            'precio_costo': '12000.00',
            'precio_venta': '22000.00',
            'stock': 4,
            'stock_minimo': 2,
        }
        res1 = self.client.post('/api/productos/', payload, format='json')
        self.assertEqual(res1.status_code, status.HTTP_201_CREATED)
        self.assertIsNone(res1.data['codigo_barras'])

        payload2 = {**payload, 'nombre': 'Rubor Satinado', 'codigo_barras': '   '}
        res2 = self.client.post('/api/productos/', payload2, format='json')
        self.assertEqual(res2.status_code, status.HTTP_201_CREATED)
        self.assertIsNone(res2.data['codigo_barras'])

        # Código de barras duplicado real sí debe rechazarse
        payload_dup = {**payload, 'nombre': 'Otro', 'codigo_barras': '770001'}
        res_dup = self.client.post('/api/productos/', payload_dup, format='json')
        self.assertEqual(res_dup.status_code, status.HTTP_400_BAD_REQUEST)

        # Valores negativos deben rechazarse
        payload_neg = {**payload, 'nombre': 'Negativo', 'precio_venta': '-100.00', 'stock': -1}
        res_neg = self.client.post('/api/productos/', payload_neg, format='json')
        self.assertEqual(res_neg.status_code, status.HTTP_400_BAD_REQUEST)

    def test_productos_filtros_query_params(self):
        res_stock_bajo = self.client.get('/api/productos/?stock_bajo=true')
        self.assertEqual(res_stock_bajo.status_code, status.HTTP_200_OK)
        ids = [p['id'] for p in res_stock_bajo.data]
        self.assertEqual(ids, [self.prod_base.id])

        res_barcode = self.client.get('/api/productos/?search=770001')
        self.assertEqual(len(res_barcode.data), 1)
        self.assertEqual(res_barcode.data[0]['id'], self.prod_labial.id)

    def test_venta_atomica_rollback_y_consolidacion(self):
        # Si el segundo producto no tiene stock suficiente, el primero NO debe descontarse
        payload_fail = {
            'metodo_pago': 'EFECTIVO',
            'items': [
                {'producto_id': self.prod_labial.id, 'cantidad': 2},
                {'producto_id': self.prod_base.id, 'cantidad': 10},
            ],
        }
        res_fail = self.client.post('/api/ventas/', payload_fail, format='json')
        self.assertEqual(res_fail.status_code, status.HTTP_400_BAD_REQUEST)
        self.prod_labial.refresh_from_db()
        self.prod_base.refresh_from_db()
        self.assertEqual(self.prod_labial.stock, 5)
        self.assertEqual(self.prod_base.stock, 2)
        self.assertEqual(Venta.objects.count(), 0)

        # Cantidades inválidas y método de pago inválido
        res_neg = self.client.post(
            '/api/ventas/',
            {'metodo_pago': 'EFECTIVO', 'items': [{'producto_id': self.prod_labial.id, 'cantidad': -2}]},
            format='json',
        )
        self.assertEqual(res_neg.status_code, status.HTTP_400_BAD_REQUEST)

        res_metodo = self.client.post(
            '/api/ventas/',
            {'metodo_pago': 'BITCOIN', 'items': [{'producto_id': self.prod_labial.id, 'cantidad': 1}]},
            format='json',
        )
        self.assertEqual(res_metodo.status_code, status.HTTP_400_BAD_REQUEST)

        # Venta válida con producto duplicado en items debe consolidarse correctamente
        payload_ok = {
            'metodo_pago': 'TRANSFERENCIA',
            'items': [
                {'producto_id': self.prod_labial.id, 'cantidad': 1},
                {'producto_id': self.prod_labial.id, 'cantidad': 2},
                {'producto_id': self.prod_base.id, 'cantidad': 1},
            ],
        }
        res_ok = self.client.post('/api/ventas/', payload_ok, format='json')
        self.assertEqual(res_ok.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Decimal(res_ok.data['total']), Decimal('89000.00'))
        self.assertEqual(res_ok.data['total_unidades'], 4)
        self.assertEqual(len(res_ok.data['detalles']), 2)

        self.prod_labial.refresh_from_db()
        self.prod_base.refresh_from_db()
        self.assertEqual(self.prod_labial.stock, 2)
        self.assertEqual(self.prod_base.stock, 1)

        # Eliminar producto asociado a venta debe devolver 400 (no 500)
        res_del_prod = self.client.delete(f'/api/productos/{self.prod_labial.id}/')
        self.assertEqual(res_del_prod.status_code, status.HTTP_400_BAD_REQUEST)

        # Editar venta debe estar bloqueado (405)
        venta_id = res_ok.data['id']
        res_put = self.client.put(f'/api/ventas/{venta_id}/', {'total': '1.00'}, format='json')
        self.assertEqual(res_put.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)

        # Anular venta debe restaurar el stock completo
        res_anular = self.client.delete(f'/api/ventas/{venta_id}/')
        self.assertEqual(res_anular.status_code, status.HTTP_200_OK)
        self.prod_labial.refresh_from_db()
        self.prod_base.refresh_from_db()
        self.assertEqual(self.prod_labial.stock, 5)
        self.assertEqual(self.prod_base.stock, 2)
        self.assertEqual(Venta.objects.count(), 0)
        self.assertEqual(DetalleVenta.objects.count(), 0)

    def test_resumen_y_exportar_excel(self):
        res_venta = self.client.post(
            '/api/ventas/',
            {
                'metodo_pago': 'TARJETA',
                'items': [{'producto_id': self.prod_labial.id, 'cantidad': 2}],
            },
            format='json',
        )
        self.assertEqual(res_venta.status_code, status.HTTP_201_CREATED)

        res_resumen = self.client.get('/api/ventas/resumen/')
        self.assertEqual(res_resumen.status_code, status.HTTP_200_OK)
        self.assertEqual(res_resumen.data['ventas_hoy_count'], 1)
        self.assertEqual(res_resumen.data['ingresos_hoy'], 36000.0)
        self.assertEqual(res_resumen.data['ganancia_estimada_hoy'], 16000.0)
        self.assertEqual(res_resumen.data['desglose_metodos']['TARJETA']['cantidad'], 1)
        self.assertEqual(res_resumen.data['desglose_metodos']['TARJETA']['total'], 36000.0)
        self.assertEqual(res_resumen.data['productos_stock_bajo'], 1)

        hoy = timezone.localdate().isoformat()
        res_excel = self.client.get(f'/api/ventas/exportar_excel/?metodo_pago=TARJETA&fecha_inicio={hoy}')
        self.assertEqual(res_excel.status_code, status.HTTP_200_OK)
        self.assertIn('spreadsheetml', res_excel['Content-Type'])
        self.assertIn('attachment; filename=', res_excel['Content-Disposition'])

        wb = openpyxl.load_workbook(BytesIO(res_excel.content))
        self.assertIn('Detalle de Ventas', wb.sheetnames)
        self.assertIn('Resumen', wb.sheetnames)
        ws = wb['Detalle de Ventas']
        self.assertEqual(ws.cell(row=2, column=4).value, 'Labial Matte')
        self.assertEqual(ws.cell(row=2, column=7).value, 2)
