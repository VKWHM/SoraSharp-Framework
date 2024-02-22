import importlib
from types import ModuleType
from typing import NoReturn

from django.db import models

from VehicleManager.controllers.base_controller import BaseController
from VehicleManager.controllers import CONTROLLERS


class VehicleTypes(models.Model):
    name = models.CharField(max_length=55, unique=True)
    controller = models.IntegerField(unique=True)


class VehicleModel(models.Model):
    name = models.CharField(max_length=25)
    type = models.ForeignKey(VehicleTypes, related_name="type", on_delete=models.CASCADE)
    connection_endpoint = models.CharField(max_length=255)
    connection_baudrate = models.IntegerField()
    use_camera = models.BooleanField(default=False)
    use_servo = models.BooleanField(default=False)
    servo_pins = models.JSONField(default=list, null=True, blank=True)
    camera_endpoint = models.CharField(max_length=255, null=True, blank=True)
    last_takeoff = models.DateTimeField(null=True)
    last_home_coordinates = models.JSONField(null=True)

    # noinspection PyTypeChecker
    def get_controller(self) -> BaseController | NoReturn:
        if self.type.controller in CONTROLLERS.keys():
            module: ModuleType = importlib.import_module(f"VehicleManager.controllers.{CONTROLLERS[self.type.controller]['module']}")
            controller = getattr(module, CONTROLLERS[self.type.controller]['class'])
            assert issubclass(controller, BaseController)
            return controller(model=self, connection_string=self.connection_endpoint,
                              baudrate=self.connection_baudrate)
        else:
            raise AttributeError(f"Controller for {self.type.name} is not found.")

    def delete(self, using=None, keep_parents=False):
        if BaseController.instances.get(self.id, None) is not None:
            del BaseController.instances[self.id]
        return super().delete(using, keep_parents)

    def __str__(self):
        return self.name

