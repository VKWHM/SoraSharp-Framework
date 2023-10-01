import asyncio
import logging
import time
from abc import ABCMeta, abstractmethod
from collections import defaultdict
from threading import Event, Thread
from typing import Dict, NoReturn, Self, Type, Union, Callable

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.db.models import Model
from dronekit import APIException, Vehicle, connect
from pymavlink import mavutil

from PluginManager.models import Plugin
from SoraSharp import MISSION_TYPES
from VehicleManager.exceptions import (MissionPreparingError,
                                       VehicleConnectionError, ArmingError)
from VehicleManager.planners import DroneMissionPlanner
from VehicleManager.utils import WaitEvents, WebSocketLogHandler

logger = logging.getLogger("VehicleManager.controller.base_controller")


class Controller(metaclass=ABCMeta):
    _instances: Dict[int, Self] = {}
    type: Union[*MISSION_TYPES] = NotImplemented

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
            cls._instances[int(model.pk)] = super().__new__(cls)
            logger.debug(f"Controller for {model} is created.")
        return cls._instances[int(model.pk)]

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

        self.__heartbeat_level = 0
        self._status = defaultdict(dict)
        self._mission_status = defaultdict(dict)
        self._channel_layer = get_channel_layer()
        self._mission_plan = None
        self._start_event = Event()
        self._connection_event = Event()
        self._connection_event.set()
        self._connected = False
        self._ready_flags = (
            WaitEvents("armed", "Waiting for the vehicle to become armable...", Event()),
            WaitEvents("mode", "Waiting for the vehicle to enter a mode...", Event()),
            WaitEvents("attitude", "Waiting for attitude information...", Event()),
            WaitEvents("gps_0", "Waiting for GPS fix...", Event()),
            WaitEvents("parameters", "Waiting for parameter download...", Event()),
        )
        self.model = model
        self.baudrate = baudrate
        self.connection_string = connection_string
        self.vehicle: Vehicle = None
        self.available_modes = None
        if self.model.use_servo:
            self._servos_pin = {index: int(pin) for index, pin in enumerate(sorted(self.model.servo_pins))}

        self.__handler = WebSocketLogHandler(self.group_name)
        self.logger = logging.getLogger(self.model.name)
        self.logger.addHandler(self.__handler)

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

    @property
    def on_mission(self):
        return self._start_event.is_set()

    @on_mission.setter
    def on_mission(self, value: bool):
        if value:
            self._start_event.set()
        else:
            self._start_event.clear()
        self._mission_status["started"] = value

    @property
    def group_name(self):
        return 'vehicle_status_group' + str(self.model.id)

    async def _broadcast_mission_status(self, state=dict()):
        self._mission_status.update(state)
        await self._channel_layer.group_send(self.group_name, {
            'type': 'send.mission.status',
            'text': self._mission_status,
        })

    async def broadcast_vehicle_status(self):
        counter = 0
        while self._connected:
            await self._channel_layer.group_send(self.group_name, {
                'type': 'send.status',
                'text': self._status,
            })

            if counter % 5 == 0:
                await self._broadcast_mission_status()

            try:
                if counter % 2 == 0 and self.check_is_armable():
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
            await asyncio.sleep(.4)
        else:
            await self._channel_layer.group_send(self.group_name, {
                'type': 'terminate',
            })

    def check_is_armable(self) -> Union[bool | NoReturn]:
        """
        Check if the vehicle is armable.

        Raises:
            ArmingError: If the vehicle is not armable due to safety checks.
        """
        for _, message, event in self._ready_flags:
            if not event.is_set():
                raise ArmingError(message)
        if not self.vehicle.is_armable:
            if self.vehicle.mode == "INITIALISING":
                raise ArmingError("Safety switch is not in the correct position.")
            if self.vehicle.gps_0.fix_type is not None and self.vehicle.gps_0.fix_type > 1:
                raise ArmingError("Waiting for GPS fix.")
            if not self.vehicle._ekf_predposhorizabs:
                raise ArmingError("EKF Prediction Position Horizontal Absolute Error.")
        return True

    def arm_vehicle(self) -> Union[bool | NoReturn]:
        if self.check_is_armable():
            self.logger.info(f"Arming vehicle {self.model.name}...")
            self.vehicle.arm(wait=False)
            return True

    def set_mission_plugin(self, plugin: Plugin) -> NoReturn:
        """
        Set the mission plugin for the controller.

        Args:
            plugin (Plugin): The mission plugin.
        """
        if not self._connected:
            raise MissionPreparingError("The vehicle is not connected.")
        if plugin.type != self.type:
            raise MissionPreparingError("The type of Mission is not compatible with Vehicle.")
        for flag in self._ready_flags:
            match flag:
                case ("parameters", msg, event) if not event.is_set():
                    self.logger.info(f"Require parameters for setting mission. {msg}")
                    event.wait()
        mission_module = getattr(plugin.get_module(), "mission")
        mission_module.Requirements(self.vehicle, self.model)
        self._mission_plan: Type[DroneMissionPlanner] = mission_module.Plan
        async_to_sync(self._broadcast_mission_status)({"mission_plugin_id": plugin.id})
        self.logger.info(f"Mission plugin {plugin} is set.")

    @property
    def has_mission(self):
        return self._mission_plan is not None

    def connect(self):
        """
        Connect to the vehicle.
        """
        try:
            self._connection_event.clear()
            self.vehicle: Vehicle = connect(self.connection_string, baud=self.baudrate)
            self.connected = True
            Thread(target=asyncio.run, args=(self.broadcast_vehicle_status(),)).start()

        except APIException as e:
            self.connected = False
            self.vehicle = None
            logger.error(f"Error: {e}. Cannot connect to the vehicle {self.model}.")
            raise VehicleConnectionError(str(e))

        autopilot, dronekit = logging.getLogger(f"{self.model.name} Autopilot"), logging.getLogger(
            f"{self.model.name} Dronekit")
        autopilot.handlers, dronekit.handlers = self.vehicle._autopilot_logger.handlers, self.vehicle._logger.handlers
        dronekit.addHandler(self.__handler), autopilot.addHandler(self.__handler)
        self.vehicle._autopilot_logger, self.vehicle._logger = autopilot, dronekit
        self.logger.info(f"Vehicle {self.model} is connected.")
        for t in ["_Controller__msg_", "_Controller__attr_"]:
            listeners = filter(lambda m: m.startswith(t), dir(self))
            for listener in listeners:
                name = listener.replace(t, "").replace("__", ".")
                if "msg" in t:
                    self.vehicle.add_message_listener(name, getattr(self, listener))
                else:
                    self.vehicle.add_attribute_listener(name, getattr(self, listener))

        self._register_listeners()

    def __msg_HEARTBEAT(self, vehicle, name, m):
        if m.type == mavutil.mavlink.MAV_TYPE_GCS:
            return
        for flag in self._ready_flags:
            match flag:
                case ("armed", _, e):
                    e.set()
                    self._status.update({"armed": vehicle.armed})
                case ("mode", _, e):
                    e.set()
                    self.available_modes = list(vehicle._mode_mapping.keys())
                    async_to_sync(self._channel_layer.group_send(self.group_name, {
                        "type": "send.modes",
                        "text": self.available_modes,
                    }))
                    self._status.update({"mode": vehicle.mode.name})

        self.vehicle.remove_message_listener("HEARTBEAT", self.__msg_HEARTBEAT)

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

    def __attr_last_heartbeat(self, vehicle, attr_name, value):
        if value >= 29:
            if self._connected:
                self.logger.error("No heartbeat in 30 seconds, aborting...")
                self.connected = False
        elif value >= 5:
            if self.__heartbeat_level < 1:
                self.logger.warning("No heartbeat in 5 seconds.")
                self.__heartbeat_level += 1
        elif value >= 1:
            if self.__heartbeat_level > 0:
                self.logger.info("Communication restored.")
                self.__heartbeat_level = 0

    @abstractmethod
    def start_mission(self) -> None: ...

    @abstractmethod
    def cancel_mission(self) -> None: ...

    @abstractmethod
    def _register_listeners(self) -> None: ...

    def _register_object_listeners(self, module) -> None:
        """
        Register attribute listeners from a module.

        Args:
            module: The module containing attribute listeners.
        """
        for prefix in ['_attr_', '_msg_', '_parameter_']:
            listeners = filter(lambda m: m.startswith(prefix), dir(module))
            for listener in listeners:
                name = listener.replace(prefix, "").replace("__", ".")
                match prefix:
                    case '_attr_':
                        self.vehicle.add_attribute_listener(name, getattr(self, listener))
                    case '_msg_':
                        self.vehicle.add_message_listener(name, getattr(self, listener))
                    case '_parameter_':
                        self.vehicle.parameters.add_attribute_listener(name.upper(), getattr(self, listener))

    def disconnect(self):
        """
        Disconnect from the vehicle.
        """
        if self._connected:
            self.vehicle.close()
            self.logger.info("Connection terminated.")
            self.connected = False

    def __del__(self):
        self.disconnect()

    class StatusListener:
        MESSAGE_LISTENER = 0
        ATTRIBUTE_LISTENER = 1

        __cancel = Event()

        def __init__(self, vehicle: Vehicle):
            """
            Initialize the StatusListener.

            """

            self.event = Event()
            self.__cancel.clear()
            self.__vehicle = vehicle
            self.__callback = None
            self.__sleep_duration = None
            self.__type = None

        @classmethod
        def cancel(cls):
            cls.__cancel.set()

        def register(self, name: str, callback: Callable, duration: int = 1,
                     type_: Union[ATTRIBUTE_LISTENER, MESSAGE_LISTENER] = ATTRIBUTE_LISTENER):
            self.__callback = callback
            self.__sleep_duration = duration
            self.__type = type_
            self.__add_listener(name)
            self.event.clear()

        def __call__(self, vehicle: Vehicle, name: str, value):
            if self.__callback is None:
                raise NotImplementedError("The Callback Function is not Implemented.")

            print(self.__cancel.is_set())
            if self.__cancel.is_set():
                self.__remove_listener(name)
                self.event.set()

            if self.__callback(value):
                self.__remove_listener(name)
                time.sleep(self.__sleep_duration)
                self.event.set()

        def __remove_listener(self, name: str):
            match self.__type:
                case self.ATTRIBUTE_LISTENER:
                    self.__vehicle.remove_attribute_listener(name, self)
                case self.MESSAGE_LISTENER:
                    self.__vehicle.remove_message_listener(name, self)

        def __add_listener(self, name: str):
            match self.__type:
                case self.ATTRIBUTE_LISTENER:
                    self.__vehicle.add_attribute_listener(name, self)
                case self.MESSAGE_LISTENER:
                    self.__vehicle.add_message_listener(name, self)
