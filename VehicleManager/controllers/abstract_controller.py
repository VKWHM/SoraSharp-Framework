from abc import ABCMeta, abstractmethod
from typing import Dict, Self

from django.db.models import Model
from dronekit import Vehicle, connect

from PluginManager.models import Plugin


class Controller(metaclass=ABCMeta):
    _instances: Dict[int, Self] = {}

    def __new__(cls, model: Model, *args, **kwargs):
        """
        Create a new instance of the Controller class or return an existing one for the same model.

        Args:
            model (Model): The model instance.
            *args: Additional arguments.
            **kwargs: Additional keyword arguments.

        Returns:
            Controller: An instance of the Controller class.
        """
        if model.pk not in cls._instances.keys():
            kwargs["model_instance"] = model
            cls._instances[model.pk] = super().__new__(cls)
        return cls._instances[model.pk]

    # noinspection PyTypeChecker
    def __init__(self, connection_string: str, baudrate: int, model: Model = None):
        """
        Initialize the Controller.

        Args:
            connection_string (str): Connection string for the drone.
            baudrate (int): Baudrate for the connection.
            model (Model, optional): The model instance. Defaults to None.
        """
        self.model = model
        self.baudrate = baudrate
        self.connection_string = connection_string
        self._vehicle: Vehicle = None
        self._mission_plan = None

    def connect(self):
        """
        Connect to the vehicle.
        """
        self._vehicle: Vehicle = connect(self.connection_string, baud=self.baudrate)
        self._register_attr_listeners()

    def set_mission_plugin(self, plugin: Plugin):
        """
        Set the mission plugin for the controller.

        Args:
            plugin (Plugin): The mission plugin.
        """
        self._mission_plan = getattr(plugin.get_module(), "mission").Plan

    @abstractmethod
    def _register_attr_listeners(self) -> None:
        pass

    def _register_module_attr_listeners(self, module) -> None:
        """
        Register attribute listeners from a module.

        Args:
            module: The module containing attribute listeners.
        """
        attr_listeners = filter(lambda m: m.startswith("_attr_"), dir(module))
        for listener in attr_listeners:
            attr_name = listener.replace("_attr_", "").replace("__", ".")
            self._vehicle.add_attribute_listener(attr_name, getattr(self, listener))
