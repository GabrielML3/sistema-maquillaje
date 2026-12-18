from django.conf import settings
from django.contrib.auth.hashers import make_password
from django.db import migrations


def crear_usuario_maira(apps, schema_editor):
    app_label, model_name = settings.AUTH_USER_MODEL.split('.')
    User = apps.get_model(app_label, model_name)
    if not User.objects.filter(username='Maira').exists():
        User.objects.create(
            username='Maira',
            first_name='Maira',
            password=make_password('030102'),
            is_staff=True,
            is_superuser=True,
            is_active=True,
        )


def revertir_usuario_maira(apps, schema_editor):
    app_label, model_name = settings.AUTH_USER_MODEL.split('.')
    User = apps.get_model(app_label, model_name)
    User.objects.filter(username='Maira').delete()


class Migration(migrations.Migration):

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ('inventario', '0002_normalize_empty_barcodes'),
    ]

    operations = [
        migrations.RunPython(crear_usuario_maira, revertir_usuario_maira),
    ]
