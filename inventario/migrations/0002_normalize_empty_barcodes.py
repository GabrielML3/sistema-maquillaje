from django.db import migrations


def normalize_empty_barcodes(apps, schema_editor):
    Producto = apps.get_model('inventario', 'Producto')
    for producto in Producto.objects.all():
        if producto.codigo_barras is not None and not producto.codigo_barras.strip():
            producto.codigo_barras = None
            producto.save(update_fields=['codigo_barras'])


class Migration(migrations.Migration):

    dependencies = [
        ('inventario', '0001_initial'),
    ]

    operations = [
        migrations.RunPython(normalize_empty_barcodes, migrations.RunPython.noop),
    ]
