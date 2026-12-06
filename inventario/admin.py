from django.contrib import admin
from .models import Categoria, Producto, Venta, DetalleVenta


@admin.register(Categoria)
class CategoriaAdmin(admin.ModelAdmin):
    list_display = ('id', 'nombre')
    search_fields = ('nombre',)
    ordering = ('nombre',)


@admin.register(Producto)
class ProductoAdmin(admin.ModelAdmin):
    list_display = (
        'id',
        'nombre',
        'marca',
        'categoria',
        'tono_color',
        'codigo_barras',
        'precio_costo',
        'precio_venta',
        'stock',
        'stock_minimo',
    )
    list_filter = ('categoria', 'marca')
    search_fields = ('nombre', 'marca', 'tono_color', 'codigo_barras')
    ordering = ('nombre',)


class DetalleVentaInline(admin.TabularInline):
    model = DetalleVenta
    extra = 0
    readonly_fields = ('producto', 'cantidad', 'precio_unitario', 'subtotal')


@admin.register(Venta)
class VentaAdmin(admin.ModelAdmin):
    list_display = ('id', 'fecha', 'metodo_pago', 'total')
    list_filter = ('metodo_pago', 'fecha')
    ordering = ('-fecha',)
    inlines = [DetalleVentaInline]
