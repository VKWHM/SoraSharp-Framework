from __future__ import annotations

import asyncio
import logging
from abc import ABCMeta, abstractmethod
from collections import defaultdict
from threading import Event
from typing import (TYPE_CHECKING, Any, DefaultDict, Dict, Never, Self,
                    Type, Union, Tuple, Optional)

from channels.layers import get_channel_layer
from dronekit import Vehicle, connect

from VehicleManager.exceptions import (ArmingError, MissionPreparingError,
                                       VehicleConnectionError)
from VehicleManager.planners import (DroneMissionPlanner,
                                     DroneMissionRequirements)
from VehicleManager.schemas import WaitEvents
from VehicleManager.utils import StatusListener, WebSocketLogHandler

if TYPE_CHECKING:
    from VehicleManager.notifiers.base_notifier import BaseNotifier
    from PluginManager.models import Plugin
    from VehicleManager.models import VehicleModel

logger = logging.getLogger("VehicleManager.controller.base_controller")


class BaseController(metaclass=ABCMeta):
    instances: Dict[int, Self] = {}
    type: str = NotImplemented
    initialized: bool = False
    model: VehicleModel
    notifier: BaseNotifier
    group_name: str
    _listener: Union[StatusListener, None]
    _status: DefaultDict[str, Union[Dict, Any]]
    _mission_status: DefaultDict
    _mission_plan: Union[Type[DroneMissionPlanner], None]
    _mission_requirements: Union[Type[DroneMissionRequirements], None]
    _start_event: Event
    _connection_event: Event
    _connected: bool
    _ready_flags: Tuple[WaitEvents, ...]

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
    def __init__(self, connection_string: str, baudrate: int, model):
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
            WaitEvents("armed", "Waiting for the vehicle to become armable...", Event()),
            WaitEvents("mode", "Waiting for the vehicle to enter a mode...", Event()),
            WaitEvents("parameters", "Waiting for parameter download...", Event()),
        )
        self._listener = None
        self._status = defaultdict(dict)
        self._mission_status = defaultdict(dict)
        self._channel_layer = get_channel_layer()
        self._mission_plan = None
        self._mission_requirements = None
        self._start_event = Event()
        self._connection_event = Event()
        self._connection_event.set()
        self._connected = False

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

    async def broadcast_vehicle_status(self):
        counter = 0
        while self._connected:
            await self._channel_layer.group_send(self.group_name, {
                'type': 'send.status',
                'text': self._status,
            })

            if counter % 2 == 0:
                await self._broadcast_mission_status()

            try:
                if counter % 2 == 0 and self.pre_arm():
                    if self.vehicle.location.global_relative_frame.alt >= .5:
                        await self._channel_layer.group_send(self.group_name, {
                            'type': 'send.ready.state',
                            'text': {
                                "level": 2,
                                "msg": "In the air",
                            },
                        })
                    else:
                        await self._channel_layer.group_send(self.group_name, {
                            'type': 'send.ready.state',
                            'text': {
                                "level": 2,
                                "msg": "Ready to fly",
                            },
                        })
            except ArmingError as e:
                await self._channel_layer.group_send(self.group_name, {
                    'type': 'send.ready_state',
                    'text': {
                        "level": 1,  # Waiting for ready
                        "msg": str(e)
                    },
                })

            counter += 1
            await asyncio.sleep(.7)
        else:
            await self._channel_layer.group_send(self.group_name, {
                'type': 'terminate',
            })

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
        if self.pre_arm():
            self.logger.info(f"Arming vehicle {self.model.name}...")
            self.vehicle.arm(wait=False)
            return True
        return False

    def pre_arm(self) -> bool | Never:
        """
        Check if the vehicle is armable.

        Raises:
            ArmingError: If the vehicle is not armable due to safety checks.
        """
        for _, message, event in self._ready_flags:
            if not event.is_set():
                raise ArmingError(message)
        return True

    def set_mission_plugin(self, plugin: Plugin, fields: Optional[Dict[str, Dict[str, Any]]] = None) -> Never | Dict[
        str, Any] | None:
        """
        Set the mission plugin for the controller.
        Args:
            plugin (Plugin): The mission plugin.
            fields (Dict[str, Dict[str, Any]]): The fields for the mission.
        """
        if not self._connected:
            raise MissionPreparingError("The vehicle is not connected.")
        if plugin.vehicle.name != self.type:
            raise MissionPreparingError("The type of Mission is not compatible with Vehicle.")
        for flag in self._ready_flags:
            match flag:
                case ("parameters", msg, event) if not event.is_set():
                    self.logger.info(f"Require parameters for setting mission. {msg}")
                    event.wait()
        mission_module = getattr(plugin.get_module(), "mission")
        self._mission_plan: Type[DroneMissionPlanner] = mission_module.Plan
        if self._mission_requirements is None or self._mission_requirements.plugin_id != plugin.id:
            self._mission_requirements: DroneMissionRequirements = mission_module.Requirements(self.vehicle, self.model,
                                                                                               plugin.id)
        req_fields = self._mission_requirements.parse_fields()  # type: ignore
        if len(req_fields) and fields is None:
            return req_fields
        elif len(req_fields) and fields is not None:
            validated_data = self._mission_requirements.validate_fields(fields)  # type: ignore
            for key, value in validated_data.items():
                setattr(self._mission_plan, key, value)
        self.notifier.mission({"mission_plugin_id": plugin.id})
        self.logger.info(f"Mission plugin {plugin} is set.")
        return None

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
                self.connected = False

    @abstractmethod
    def start_mission(self) -> None:
        raise NotImplementedError("start_mission method must be implemented in child classes")

    @abstractmethod
    def cancel_mission(self) -> None:
        raise NotImplementedError("cancel_mission method must be implemented in child classes")

    @abstractmethod
    def _register_listeners(self) -> None:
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
