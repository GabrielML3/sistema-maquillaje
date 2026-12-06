from rest_framework import serializers
from .models import Categoria, Producto, Venta, DetalleVenta


class CategoriaSerializer(serializers.ModelSerializer):
    productos_count = serializers.SerializerMethodField()

    class Meta:
        model = Categoria
        fields = ['id', 'nombre', 'productos_count']

    def get_productos_count(self, obj):
        if hasattr(obj, 'productos_count'):
            return obj.productos_count
        return obj.productos.count()

    def validate_nombre(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError('El nombre de la categoría no puede estar vacío.')
        qs = Categoria.objects.filter(nombre__iexact=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError('Ya existe una categoría con este nombre.')
        return cleaned


class ProductoSerializer(serializers.ModelSerializer):
    categoria_nombre = serializers.ReadOnlyField(source='categoria.nombre')
    codigo_barras = serializers.CharField(
        max_length=100, required=False, allow_blank=True, allow_null=True
    )

    class Meta:
        model = Producto
        fields = [
            'id',
            'codigo_barras',
            'nombre',
            'marca',
            'categoria',
            'categoria_nombre',
            'tono_color',
            'precio_costo',
            'precio_venta',
            'stock',
            'stock_minimo',
            'creado_en',
        ]
        read_only_fields = ['id', 'creado_en', 'categoria_nombre']

    def validate_nombre(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError('El nombre del producto es obligatorio.')
        return cleaned

    def validate_codigo_barras(self, value):
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            return None
        qs = Producto.objects.filter(codigo_barras=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError('Ya existe un producto registrado con este código de barras.')
        return cleaned

    def validate_precio_costo(self, value):
        if value < 0:
            raise serializers.ValidationError('El precio de costo no puede ser negativo.')
        return value

    def validate_precio_venta(self, value):
        if value < 0:
            raise serializers.ValidationError('El precio de venta no puede ser negativo.')
        return value

    def validate_stock(self, value):
        if value < 0:
            raise serializers.ValidationError('El stock no puede ser negativo.')
        return value

    def validate_stock_minimo(self, value):
        if value < 0:
            raise serializers.ValidationError('El stock mínimo no puede ser negativo.')
        return value


class DetalleVentaSerializer(serializers.ModelSerializer):
    producto_nombre = serializers.ReadOnlyField(source='producto.nombre')
    producto_marca = serializers.ReadOnlyField(source='producto.marca')
    tono_color = serializers.ReadOnlyField(source='producto.tono_color')

    class Meta:
        model = DetalleVenta
        fields = [
            'id',
            'producto',
            'producto_nombre',
            'producto_marca',
            'tono_color',
            'cantidad',
            'precio_unitario',
            'subtotal',
        ]


class VentaSerializer(serializers.ModelSerializer):
    detalles = DetalleVentaSerializer(many=True, read_only=True)
    metodo_pago_display = serializers.CharField(source='get_metodo_pago_display', read_only=True)
    total_unidades = serializers.SerializerMethodField()

    class Meta:
        model = Venta
        fields = ['id', 'fecha', 'total', 'metodo_pago', 'metodo_pago_display', 'total_unidades', 'detalles']

    def get_total_unidades(self, obj):
        return sum(d.cantidad for d in obj.detalles.all())
