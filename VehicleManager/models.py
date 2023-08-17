import importlib
from types import ModuleType

from django.db import models

from VehicleManager.controllers import Controller


class VehicleTypes(models.Model):
    name = models.CharField(max_length=255)
    controller = models.CharField(max_length=255)


class Vehicle(models.Model):
    name = models.CharField(max_length=255)
    type = models.ForeignKey(VehicleTypes, on_delete=models.CASCADE)
    use_camera = models.BooleanField(default=False)
    camera_endpoint = models.CharField(max_length=255)
    last_takeoff = models.DateTimeField()
    connection_endpoint = models.CharField(max_length=255)
    connection_baudrate = models.IntegerField()

    # noinspection PyTypeChecker
    def get_controller(self):
        try:
            module: ModuleType = importlib.import_module("VehicleManager.controllers")
            if hasattr(self.type.controller, module):
                controller = getattr(self.type.controller, module)
                assert issubclass(controller, Controller)
                return controller(connection_string=self.connection_endpoint, baudrate=self.connection_baudrate, model_instance=self)
        except (ImportError, AttributeError):
            pass
        return None

