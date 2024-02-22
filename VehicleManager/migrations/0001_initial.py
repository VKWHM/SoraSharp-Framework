import django.db.models.deletion
from django.apps import AppConfig
from django.db import migrations, models


def create_vehicle_types(apps: AppConfig, schema_editor) -> None:
    model = apps.get_model("VehicleManager", "VehicleTypes")
    model.objects.create(name="drone", controller=1)


def remove_vehicle_types(apps: AppConfig, schema_editor) -> None:
    model = apps.get_model("VehicleManager", "VehicleTypes")
    model.objects.filter(type="drone", controller=1).delete()


class Migration(migrations.Migration):
    initial = True

    dependencies = [
    ]

    operations = [
        migrations.CreateModel(
            name='VehicleTypes',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name', models.CharField(max_length=255)),
                ('controller', models.IntegerField(unique=True)),
            ],
        ),
        migrations.CreateModel(
            name='VehicleModel',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name', models.CharField(max_length=255)),
                ('use_camera', models.BooleanField(default=False)),
                ('camera_endpoint', models.CharField(max_length=255)),
                ('last_takeoff', models.DateTimeField()),
                ('connection_endpoint', models.CharField(max_length=255)),
                ('connection_baudrate', models.IntegerField()),
                ('type',
                 models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='VehicleManager.vehicletypes')),
            ],
        ),
        migrations.RunPython(create_vehicle_types, remove_vehicle_types),
    ]
