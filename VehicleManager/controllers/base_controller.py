from __future__ import annotations

import logging
from abc import ABCMeta, abstractmethod
from threading import Event
from typing import (TYPE_CHECKING, Never, Self)

from channels.layers import get_channel_layer
from dronekit import Vehicle, connect

from VehicleManager.exceptions import (ArmingError, VehicleConnectionError)
from VehicleManager.schemas import WaitEvents
from VehicleManager.utils import StatusListener, WebSocketLogHandler

if TYPE_CHECKING:
    from VehicleManager.models import VehicleModel
    from VehicleManager.notifiers.base_notifier import BaseNotifier

logger = logging.getLogger("VehicleManager.controller.base_controller")


class BaseController(metaclass=ABCMeta):
    instances: dict[int, Self] = {}
    type: str = NotImplemented
    initialized: bool = False
    model: VehicleModel
    notifier: BaseNotifier
    group_name: str
    logger: logging.Logger
    _listener: StatusListener | None
    _start_event: Event
    _connection_event: Event
    _connected: bool
    _ready_flags: tuple[WaitEvents, ...]

    # noinspection PyTypeChecker
    def __new__(cls, model, *args, **kwargs):
        """
        Create a new instance of the Controller class or return an existing one for the same model.

        Args:
            model (VehicleModel): The model instance.
            *args: Additional arguments.
            **kwargs: Additional keyword arguments.

        Returns:
            BaseController: An instance of the Controller class.
        """
        if model.pk not in cls.instances.keys():
            kwargs["model_instance"] = model
            cls.instances[int(model.pk)] = super().__new__(cls)
            logger.debug(f"Controller for {model} is created.")
        return cls.instances[int(model.pk)]

    # noinspection PyTypeChecker
    def __init__(self, connection_string: str, baudrate: int, model: VehicleModel):
        """
        Initialize the Controller.

        Args:
            connection_string (str): Connection string for the drone.
            baud rate (int): Baud-rate for the connection.
            model (VehicleModel): The model instance.
        """
        if getattr(self, 'initialized', False):
            return  # to prevent re-initialization
        self.initialized = True
        self.model = model
        self.group_name = f"vehicle_{model.pk}"
        self.baudrate = baudrate
        self.connection_string = connection_string
        self.vehicle: Vehicle = None
        self.available_modes = None
        if self.model.use_servo:
            self._servos_pin = {index: int(pin) for index, pin in enumerate(sorted(self.model.servo_pins))}

        self.__handler = WebSocketLogHandler(self.group_name)
        self.logger = logging.getLogger(self.model.name)
        self.logger.addHandler(self.__handler)
        self.logger.setLevel(logging.DEBUG)

        self._ready_flags = (
            *(self._ready_flags if hasattr(self, "_ready_flags") else ()),
            WaitEvents("armed", "Waiting for the vehicle to become armable...", Event()),
            WaitEvents("mode", "Waiting for the vehicle to enter a mode...", Event()),
            WaitEvents("parameters", "Waiting for parameter download...", Event()),
        )
        self._listener = None
        self._channel_layer = get_channel_layer()
        self._start_event = Event()
        self._connection_event = Event()
        self._connection_event.set()
        self._connected = False
        super().__init__()

    @property
    def connected(self):
        if not self._connection_event.is_set():
            self._connection_event.wait()
        return self._connected

    @connected.setter
    def connected(self, value):
        if not self._connection_event.is_set():
            self._connection_event.set()
        self._connected = value

    def connect(self) -> None | Never:
        """
        Connect to the vehicle.
        """
        try:
            self._connection_event.clear()
            self.vehicle = connect(self.connection_string, baud=self.baudrate)
            self.connected = True
            self.notifier.start()

        except Exception as e:
            self.connected = False
            self.vehicle = None
            logger.error(f"Error: {e}. Cannot connect to the vehicle {self.model}.")
            raise VehicleConnectionError(str(e))

        autopilot, dronekit = logging.getLogger(f"{self.model.name} Autopilot"), logging.getLogger(
            f"{self.model.name} Dronekit")
        autopilot.handlers, dronekit.handlers = self.vehicle._autopilot_logger.handlers, self.vehicle._logger.handlers
        dronekit.addHandler(self.__handler)
        autopilot.addHandler(self.__handler)
        self.vehicle._autopilot_logger, self.vehicle._logger = autopilot, dronekit
        self.logger.info(f"Vehicle {self.model} is connected.")
        self._register_listeners()
        return None

    def arm(self) -> bool | Never:
        """
        Arms the vehicle if it is armable.

        Returns:
            bool: True if the vehicle is successfully armed, False otherwise.

        Raises:
            ArmingError: If the vehicle is not armable due to safety checks.
        """
        if self.pre_arm():
            self.logger.info(f"Arming vehicle {self.model.name}...")
            self.vehicle.arm(wait=False)
            return True
        return False

    def pre_arm(self, raise_error=True) -> bool | Never:
        """
        Checks if the vehicle is ready to be armed. This involves checking various readiness flags.

        Args:
            raise_error (bool): Determines whether to raise an ArmingError if the vehicle is not armable.
                                Defaults to True.

        Returns:
            bool: True if the vehicle is ready to be armed, False otherwise.

        Raises:
            ArmingError: If the vehicle is not ready to be armed and raise_error is True.
        """
        for _, message, event in self._ready_flags:
            if not event.is_set():
                if not raise_error:
                    return False
                raise ArmingError(message)
        return True

    def _init_attr_parameters(self, *_):
        for flag in self._ready_flags:
            match flag:
                case ("parameters", _, e):
                    e.set()
                    break
        self.vehicle.remove_attribute_listener("parameters", self._init_attr_parameters)

    def _init_attr_last_heartbeat(self, vehicle: Vehicle, _, value):
        if value >= 29:
            if self._connected:
                self.logger.error("Communication lost!")
                vehicle.remove_attribute_listener("last_heartbeat", self._init_attr_last_heartbeat)
                self.disconnect()

    @abstractmethod
    def start_mission(self) -> None:
        """
        Start the mission for the vehicle. This method must be implemented in child classes.
        """
        raise NotImplementedError("start_mission method must be implemented in child classes")

    @abstractmethod
    def cancel_mission(self) -> None:
        """
        Cancel the current mission for the vehicle. This method must be implemented in child classes.
        """
        raise NotImplementedError("cancel_mission method must be implemented in child classes")

    @abstractmethod
    def _register_listeners(self) -> None:
        """
        Register attribute listeners for the vehicle. This method must be implemented in child classes.
        """
        raise NotImplementedError("_register_listeners method must be implemented in child classes")

    def _register_object_listeners(self, module, prefix='') -> None:
        """
        Register attribute listeners from a module.

        Args:
            module: The module containing attribute listeners.
        """
        for listener_type in ['attr', 'msg', 'parameter']:
            method_prefix = f'_{prefix}_{listener_type}_' if prefix else f'_{listener_type}_'
            listeners = filter(lambda m: m.startswith(method_prefix), dir(module))
            for listener in listeners:
                name = listener.replace(method_prefix, '').replace('__', '.')
                match listener_type:
                    case 'attr':
                        self.vehicle.add_attribute_listener(name, getattr(module, listener))
                    case 'msg':
                        self.vehicle.add_message_listener(name, getattr(module, listener))
                    case 'parameter':
                        self.vehicle.parameters.add_attribute_listener(name.upper(), getattr(module, listener))

    def disconnect(self):
        """
        Disconnect from the vehicle.
        """
        if self._connected:
            self.vehicle.close()
            self.logger.info("Connection terminated.")
            self.connected = False
            self.notifier.stop()

    def __del__(self):
        self.disconnect()
