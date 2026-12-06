from datetime import datetime, time
from decimal import Decimal

from django.db import transaction
from django.db.models import Count, F, Q, Sum
from django.db.models.deletion import ProtectedError
from django.http import HttpResponse
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
import openpyxl
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

from .models import Categoria, DetalleVenta, Producto, Venta
from .serializers import CategoriaSerializer, ProductoSerializer, VentaSerializer


class CategoriaViewSet(viewsets.ModelViewSet):
    queryset = Categoria.objects.annotate(productos_count=Count('productos')).order_by('nombre')
    serializer_class = CategoriaSerializer

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        try:
            self.perform_destroy(instance)
        except ProtectedError:
            return Response(
                {
                    'error': (
                        f'No se puede eliminar la categoría "{instance.nombre}" '
                        'porque tiene productos asociados.'
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)


class ProductoViewSet(viewsets.ModelViewSet):
    queryset = Producto.objects.select_related('categoria').order_by('nombre')
    serializer_class = ProductoSerializer

    def get_queryset(self):
        queryset = super().get_queryset()
        categoria = self.request.query_params.get('categoria')
        codigo_barras = self.request.query_params.get('codigo_barras')
        stock_bajo = self.request.query_params.get('stock_bajo')
        search = self.request.query_params.get('search')

        if categoria:
            queryset = queryset.filter(categoria_id=categoria)
        if codigo_barras:
            queryset = queryset.filter(codigo_barras=codigo_barras.strip())
        if stock_bajo and stock_bajo.lower() in ('true', '1', 'si'):
            queryset = queryset.filter(stock__lte=F('stock_minimo'))
        if search:
            term = search.strip()
            queryset = queryset.filter(
                Q(nombre__icontains=term)
                | Q(marca__icontains=term)
                | Q(tono_color__icontains=term)
                | Q(codigo_barras__icontains=term)
            )
        return queryset

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        try:
            self.perform_destroy(instance)
        except ProtectedError:
            return Response(
                {
                    'error': (
                        f'No se puede eliminar "{instance.nombre}" porque está asociado '
                        'a ventas registradas.'
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)


def _parse_local_date_bound(date_str, is_end=False):
    parsed = datetime.strptime(date_str.strip(), '%Y-%m-%d').date()
    bound_time = time.max if is_end else time.min
    naive_dt = datetime.combine(parsed, bound_time)
    return timezone.make_aware(naive_dt, timezone.get_current_timezone())


class VentaViewSet(viewsets.ModelViewSet):
    queryset = Venta.objects.prefetch_related('detalles__producto').order_by('-fecha')
    serializer_class = VentaSerializer

    def get_queryset(self):
        queryset = super().get_queryset()
        metodo_pago = self.request.query_params.get('metodo_pago')
        fecha_inicio = self.request.query_params.get('fecha_inicio')
        fecha_fin = self.request.query_params.get('fecha_fin')
        search = self.request.query_params.get('search')

        if metodo_pago:
            queryset = queryset.filter(metodo_pago=metodo_pago.strip().upper())

        if fecha_inicio:
            try:
                queryset = queryset.filter(fecha__gte=_parse_local_date_bound(fecha_inicio, is_end=False))
            except ValueError:
                pass

        if fecha_fin:
            try:
                queryset = queryset.filter(fecha__lte=_parse_local_date_bound(fecha_fin, is_end=True))
            except ValueError:
                pass

        if search:
            term = search.strip().lstrip('#')
            query = Q(detalles__producto__nombre__icontains=term)
            if term.isdigit():
                query |= Q(id=int(term))
            queryset = queryset.filter(query).distinct()

        return queryset

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        data = request.data
        items = data.get('items', [])
        metodo_pago = str(data.get('metodo_pago', 'EFECTIVO')).strip().upper()

        metodos_validos = dict(Venta.METODOS_PAGO)
        if metodo_pago not in metodos_validos:
            return Response(
                {'error': f'Método de pago inválido: "{metodo_pago}".'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not isinstance(items, list) or len(items) == 0:
            return Response(
                {'error': 'El carrito está vacío.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Validar y consolidar cantidades por producto_id antes de tocar el inventario
        cantidades_por_producto = {}
        orden_productos = []

        for item in items:
            if not isinstance(item, dict):
                return Response(
                    {'error': 'Formato de ítem inválido en el carrito.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            raw_id = item.get('producto_id')
            raw_cantidad = item.get('cantidad')

            try:
                producto_id = int(raw_id)
                cantidad = int(raw_cantidad)
            except (TypeError, ValueError):
                return Response(
                    {'error': 'Cada producto debe tener un identificador y una cantidad entera válida.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if cantidad <= 0:
                return Response(
                    {'error': 'La cantidad de cada producto debe ser mayor a cero.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if producto_id not in cantidades_por_producto:
                cantidades_por_producto[producto_id] = 0
                orden_productos.append(producto_id)
            cantidades_por_producto[producto_id] += cantidad

        # Bloquear productos en orden determinístico para prevenir condiciones de carrera
        productos_bloqueados = {
            p.id: p
            for p in Producto.objects.select_for_update().filter(id__in=orden_productos).order_by('id')
        }

        total_venta = Decimal('0.00')
        detalles_a_crear = []

        for producto_id in orden_productos:
            producto = productos_bloqueados.get(producto_id)
            if producto is None:
                transaction.set_rollback(True)
                return Response(
                    {'error': f'Producto ID {producto_id} no encontrado.'},
                    status=status.HTTP_404_NOT_FOUND,
                )

            cantidad = cantidades_por_producto[producto_id]
            if producto.stock < cantidad:
                transaction.set_rollback(True)
                tono = f' ({producto.tono_color})' if producto.tono_color else ''
                return Response(
                    {
                        'error': (
                            f'Stock insuficiente para {producto.nombre}{tono}. '
                            f'Disponible: {producto.stock}, solicitado: {cantidad}.'
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            subtotal = producto.precio_venta * cantidad
            total_venta += subtotal
            detalles_a_crear.append(
                {
                    'producto': producto,
                    'cantidad': cantidad,
                    'precio_unitario': producto.precio_venta,
                    'subtotal': subtotal,
                }
            )

        # Todas las validaciones pasaron: descontar stock y registrar venta
        for detalle in detalles_a_crear:
            producto = detalle['producto']
            producto.stock -= detalle['cantidad']
            producto.save(update_fields=['stock'])

        venta = Venta.objects.create(total=total_venta, metodo_pago=metodo_pago)

        DetalleVenta.objects.bulk_create(
            [
                DetalleVenta(
                    venta=venta,
                    producto=detalle['producto'],
                    cantidad=detalle['cantidad'],
                    precio_unitario=detalle['precio_unitario'],
                    subtotal=detalle['subtotal'],
                )
                for detalle in detalles_a_crear
            ]
        )

        venta_completa = Venta.objects.prefetch_related('detalles__producto').get(pk=venta.pk)
        serializer = self.get_serializer(venta_completa)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    def update(self, request, *args, **kwargs):
        return Response(
            {
                'error': (
                    'Las ventas registradas no se pueden editar. '
                    'Si necesitas corregirla, anúlala y registra una nueva venta.'
                )
            },
            status=status.HTTP_405_METHOD_NOT_ALLOWED,
        )

    def partial_update(self, request, *args, **kwargs):
        return self.update(request, *args, **kwargs)

    @transaction.atomic
    def destroy(self, request, *args, **kwargs):
        venta = self.get_object()
        venta_id = venta.id
        detalles = list(venta.detalles.select_related('producto').all())

        producto_ids = sorted({d.producto_id for d in detalles})
        productos_bloqueados = {
            p.id: p
            for p in Producto.objects.select_for_update().filter(id__in=producto_ids).order_by('id')
        }

        for detalle in detalles:
            producto = productos_bloqueados[detalle.producto_id]
            producto.stock += detalle.cantidad
            producto.save(update_fields=['stock'])

        venta.delete()
        return Response(
            {'message': f'Venta #{venta_id} anulada y stock restaurado correctamente.'},
            status=status.HTTP_200_OK,
        )

    @action(detail=False, methods=['get'])
    def resumen(self, request):
        hoy = timezone.localdate()
        inicio_hoy = timezone.make_aware(datetime.combine(hoy, time.min), timezone.get_current_timezone())
        fin_hoy = timezone.make_aware(datetime.combine(hoy, time.max), timezone.get_current_timezone())

        ventas_qs = Venta.objects.all()
        ventas_hoy_qs = ventas_qs.filter(fecha__range=(inicio_hoy, fin_hoy))

        ingresos_totales = ventas_qs.aggregate(total=Sum('total'))['total'] or Decimal('0.00')
        ingresos_hoy = ventas_hoy_qs.aggregate(total=Sum('total'))['total'] or Decimal('0.00')

        detalles_totales = DetalleVenta.objects.select_related('producto')
        detalles_hoy = detalles_totales.filter(venta__fecha__range=(inicio_hoy, fin_hoy))

        unidades_totales = detalles_totales.aggregate(u=Sum('cantidad'))['u'] or 0
        unidades_hoy = detalles_hoy.aggregate(u=Sum('cantidad'))['u'] or 0

        ganancia_total = sum(
            (d.precio_unitario - d.producto.precio_costo) * d.cantidad for d in detalles_totales
        )
        ganancia_hoy = sum(
            (d.precio_unitario - d.producto.precio_costo) * d.cantidad for d in detalles_hoy
        )

        desglose_raw = (
            ventas_qs.values('metodo_pago')
            .annotate(total=Sum('total'), cantidad=Count('id'))
            .order_by('metodo_pago')
        )
        desglose_map = {
            row['metodo_pago']: {
                'total': float(row['total'] or 0),
                'cantidad': row['cantidad'],
            }
            for row in desglose_raw
        }
        desglose_metodos = {
            codigo: desglose_map.get(codigo, {'total': 0.0, 'cantidad': 0})
            for codigo, _ in Venta.METODOS_PAGO
        }

        productos_qs = Producto.objects.all()
        productos_agotados = productos_qs.filter(stock=0).count()
        productos_stock_bajo = productos_qs.filter(stock__gt=0, stock__lte=F('stock_minimo')).count()

        return Response(
            {
                'fecha_actual': hoy.isoformat(),
                'ventas_hoy_count': ventas_hoy_qs.count(),
                'ingresos_hoy': float(ingresos_hoy),
                'ingresos_totales': float(ingresos_totales),
                'total_transacciones': ventas_qs.count(),
                'unidades_vendidas_hoy': unidades_hoy,
                'unidades_vendidas_totales': unidades_totales,
                'ganancia_estimada_hoy': float(ganancia_hoy),
                'ganancia_estimada_total': float(ganancia_total),
                'desglose_metodos': desglose_metodos,
                'productos_total': productos_qs.count(),
                'productos_stock_bajo': productos_stock_bajo,
                'productos_agotados': productos_agotados,
            }
        )

    @action(detail=False, methods=['get'])
    def exportar_excel(self, request):
        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = 'Detalle de Ventas'

        headers = [
            'ID Venta',
            'Fecha (Bogotá)',
            'Método de Pago',
            'Producto',
            'Marca',
            'Tono / Color',
            'Cantidad',
            'Precio Unitario',
            'Subtotal',
            'Total Venta',
        ]
        ws.append(headers)

        header_fill = PatternFill(start_color='8C6D58', end_color='8C6D58', fill_type='solid')
        header_font = Font(color='FFFFFF', bold=True)
        total_fill = PatternFill(start_color='FAF7F2', end_color='FAF7F2', fill_type='solid')
        bold_font = Font(bold=True, color='4A3B32')
        thin_border = Border(
            bottom=Side(style='thin', color='E8DFD8'),
            top=Side(style='thin', color='E8DFD8'),
        )

        for cell in ws[1]:
            cell.fill = header_fill
            cell.font = header_font
            cell.alignment = Alignment(horizontal='center', vertical='center')

        ventas = list(self.get_queryset())
        total_unidades = 0
        total_ingresos = Decimal('0.00')
        resumen_metodos = {codigo: [etiqueta, 0, Decimal('0.00')] for codigo, etiqueta in Venta.METODOS_PAGO}

        for venta in ventas:
            fecha_local = timezone.localtime(venta.fecha).strftime('%Y-%m-%d %H:%M')
            total_ingresos += venta.total
            if venta.metodo_pago in resumen_metodos:
                resumen_metodos[venta.metodo_pago][1] += 1
                resumen_metodos[venta.metodo_pago][2] += venta.total

            for detalle in venta.detalles.all():
                total_unidades += detalle.cantidad
                ws.append(
                    [
                        venta.id,
                        fecha_local,
                        venta.get_metodo_pago_display(),
                        detalle.producto.nombre,
                        detalle.producto.marca or '-',
                        detalle.producto.tono_color or '-',
                        detalle.cantidad,
                        float(detalle.precio_unitario),
                        float(detalle.subtotal),
                        float(venta.total),
                    ]
                )
                row_idx = ws.max_row
                for col_idx in (8, 9, 10):
                    ws.cell(row=row_idx, column=col_idx).number_format = '$#,##0'

        # Fila de totales
        ws.append(['', '', '', '', '', 'TOTALES', total_unidades, '', float(total_ingresos), ''])
        total_row = ws.max_row
        for col_idx in range(1, len(headers) + 1):
            cell = ws.cell(row=total_row, column=col_idx)
            cell.fill = total_fill
            cell.font = bold_font
            cell.border = thin_border
        ws.cell(row=total_row, column=9).number_format = '$#,##0'

        for col in ws.columns:
            max_len = max(len(str(cell.value or '')) for cell in col)
            ws.column_dimensions[get_column_letter(col[0].column)].width = min(max_len + 4, 38)

        # Segunda hoja: Resumen por método de pago
        ws_res = wb.create_sheet(title='Resumen')
        ws_res.append(['Método de Pago', 'Cantidad de Ventas', 'Total Recaudado'])
        for cell in ws_res[1]:
            cell.fill = header_fill
            cell.font = header_font
            cell.alignment = Alignment(horizontal='center', vertical='center')

        for _, (etiqueta, cant, monto) in resumen_metodos.items():
            ws_res.append([etiqueta, cant, float(monto)])
            ws_res.cell(row=ws_res.max_row, column=3).number_format = '$#,##0'

        ws_res.append(['TOTAL GENERAL', len(ventas), float(total_ingresos)])
        for col_idx in range(1, 4):
            cell = ws_res.cell(row=ws_res.max_row, column=col_idx)
            cell.fill = total_fill
            cell.font = bold_font
            cell.border = thin_border
        ws_res.cell(row=ws_res.max_row, column=3).number_format = '$#,##0'

        for col in ws_res.columns:
            max_len = max(len(str(cell.value or '')) for cell in col)
            ws_res.column_dimensions[get_column_letter(col[0].column)].width = max_len + 4

        fecha_archivo = timezone.localdate().strftime('%Y-%m-%d')
        response = HttpResponse(
            content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        )
        response['Content-Disposition'] = f'attachment; filename="reporte_ventas_{fecha_archivo}.xlsx"'
        wb.save(response)
        return response
