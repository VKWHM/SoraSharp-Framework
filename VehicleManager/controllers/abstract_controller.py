import logging
from abc import ABCMeta, abstractmethod
from threading import Event
from typing import Dict, NoReturn, Self, Type

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.db.models import Model
from dronekit import APIException, Vehicle, connect
from pymavlink import mavutil

from PluginManager.models import Plugin
from VehicleManager.exceptions import (MissionPreparingError,
                                       VehicleConnectionError)
from VehicleManager.planners import DroneMissionPlanner
from VehicleManager.utils import WaitEvents

logger = logging.getLogger("VehicleManager")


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
            logger.debug(f"Controller for {model} is created.")
        return cls._instances[model.pk]

    # noinspection PyTypeChecker
    def __init__(self, connection_string: str, baudrate: int, model: Model = None):
        """
        Initialize the Controller.

        Args:
            connection_string (str): Connection string for the drone.
            baud rate (int): Baud-rate for the connection.
            model (Model, optional): The model instance. Defaults to None.
        """
        if getattr(self, 'initialized', False):
            return  # to prevent re-initialization
        self.initialized = True
        self.model = model
        self.baudrate = baudrate
        self.connection_string = connection_string
        self.vehicle: Vehicle = None
        self._mission_plan = None
        self.connected = False
        self._ready_flags = (
            WaitEvents("armed", "Waiting for the vehicle to become armed...", Event()),
            WaitEvents("mode", "Waiting for the vehicle to enter a mode...", Event()),
            WaitEvents("attitude", "Waiting for attitude information...", Event()),
            WaitEvents("gps_0", "Waiting for GPS fix...", Event()),
            WaitEvents("parameters", "Waiting for parameter download...", Event()),
        )
        if self.model.use_servo:
            self._servos_pin = {index: int(pin) for index, pin in enumerate(sorted(self.model.servo_pins))}

    @async_to_sync
    async def broadcast_vehicle_status(self, message: Dict):
        if self.connected:
            channel_layer = get_channel_layer()
            await channel_layer.group_send("vehicle_status_group_" + str(self.model.id), {
                'type': 'send.status',
                'text': message,
            })

    def set_mission_plugin(self, plugin: Plugin) -> NoReturn:
        """
        Set the mission plugin for the controller.

        Args:
            plugin (Plugin): The mission plugin.
        """
        if not self.connected:
            raise MissionPreparingError("The vehicle is not connected.")
        mission_module = getattr(plugin.get_module(), "mission")
        mission_module.Requirements(self.vehicle, self.model)
        self._mission_plan: Type[DroneMissionPlanner] = mission_module.Plan
        logger.info(f"Mission plugin {plugin} is set.")

    def connect(self):
        """
        Connect to the vehicle.
        """
        try:
            self.vehicle: Vehicle = connect(self.connection_string, baud=self.baudrate)
            self.connected = True

        except APIException as e:
            self.connected = False
            self.vehicle = None
            logger.error(f"Error: {e}. Cannot connect to the vehicle {self.model}.")
            raise VehicleConnectionError(f"Cannot connect to the vehicle {self.model}.")

        logger.info(f"Vehicle {self.model} is connected.")
        for t in ["__msg_", "__attr_"]:
            listeners = filter(lambda m: m.startswith(t), dir(self))
            for listener in listeners:
                attr_name = listener.replace(t, "").replace("__", ".")
                self.vehicle.add_message_listener(attr_name, getattr(self, listener))

        self._register_attr_listeners()

        # for _, message, event in self._ready_flags:
        #     print(message)
        #     event.wait()
        # print("Vehicle is ready.")

    def __msg_HEARTBEAT(self, vehicle, name, m):
        if m.type == mavutil.mavlink.MAV_TYPE_GCS:
            return
        for flag in self._ready_flags:
            match flag:
                case (name, _, e) if name in ("armed", "mode"):
                    e.set(), e.set()
        self.vehicle.remove_message_listener("armed", self.__msg_HEARTBEAT)

    def __attr_parameters(self, *args, **kwargs):
        for flag in self._ready_flags:
            match flag:
                case ("parameters", _, e):
                    e.set()
                    break
        self.vehicle.remove_attribute_listener("parameters", self.__attr_parameters)

    def __attr_attitude(self, *args, **kwargs):
        for flag in self._ready_flags:
            match flag:
                case ("attitude", _, e):
                    e.set()
                    break
        self.vehicle.remove_message_listener("attitude", self.__attr_attitude)

    def __attr_gps_0(self, *args, **kwargs):
        for flag in self._ready_flags:
            match flag:
                case ("gps_0", _, e):
                    e.set()
                    break
        self.vehicle.remove_message_listener("gps_0", self.__attr_gps_0)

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
            self.vehicle.add_attribute_listener(attr_name, getattr(self, listener))

    def disconnect(self):
        if self.connected:
            self.vehicle.close()
            self.vehicle = None

    def __del__(self):
        self.disconnect()
