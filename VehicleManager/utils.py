import logging
import math
import re
import time
import warnings
from queue import Queue
from threading import Event
from typing import Callable, Optional, Union

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from dronekit import LocationGlobalRelative, Vehicle

from VehicleManager.schemas import (ListenerTypes, QueueCommand,
                                    QueueCommandTypes)

with warnings.catch_warnings():
    warnings.filterwarnings("ignore", category=FutureWarning)
    from coordinates.converter import convert_degrees_to_decimal


# Classes

## 32°21'21"
class GPSLocation(LocationGlobalRelative):
    def __init__(self, lat: str, lon: str, alt: float):
        pattern = re.compile(r"(([0-9.-]+)°)?(([0-9.-]+)')?(([0-9.-]+)[('')|\"])?")
        lat_result = pattern.search(lat)
        lon_result = pattern.search(lon)
        if lat_result.group(0) != '' and lon_result.group(0) != '':
            lat_deg = float(lat_result.group(
                2) if lat_result.group(2) is not None else 0)
            lat_min = float(lat_result.group(
                4) if lat_result.group(4) is not None else 0)
            lat_sec = float(lat_result.group(
                6) if lat_result.group(6) is not None else 0)
            lon_deg = float(lon_result.group(
                2) if lon_result.group(2) is not None else 0)
            lon_min = float(lon_result.group(
                4) if lon_result.group(4) is not None else 0)
            lon_sec = float(lon_result.group(
                6) if lon_result.group(6) is not None else 0)
            lat_dd = convert_degrees_to_decimal(lat_deg, lat_min, lat_sec)
            lon_dd = convert_degrees_to_decimal(lon_deg, lon_min, lon_sec)
        else:
            lat_dd = float(lat)
            lon_dd = float(lon)
        super().__init__(lat_dd, lon_dd, alt)

    def export(self):
        return [self.lat, self.lon, self.alt]


class DependencyInjector:
    def __init__(self):
        self.dependencies = {}

    def register(self, dependency, name=None):
        if name is None:
            name = dependency.__name__
        self.dependencies[name] = dependency

    def resolve(self, func):
        def wrapper(*args, **kwargs):
            arg_names = func.__code__.co_varnames
            for arg_name in arg_names:
                if arg_name in self.dependencies:
                    kwargs[arg_name] = self.dependencies[arg_name]
            return func(*args, **kwargs)

        return wrapper


class CustomLogFormatter(logging.Formatter):
    def format(self, record):
        timestamp = self.format_timestamp(record.created)
        log_message = f"[{timestamp}] [{record.levelname}] [{record.name}]: {record.getMessage()}"
        return log_message

    @staticmethod
    def format_timestamp(timestamp):
        return time.strftime("%H:%M:%S", time.localtime(timestamp))


class WebSocketLogHandler(logging.Handler):
    level = logging.DEBUG

    def __init__(self, group, *args, **kwargs):
        self.group = group
        super().__init__(*args, **kwargs)
        self.setFormatter(CustomLogFormatter())  # Set the custom formatter here

    def emit(self, record: logging.LogRecord):
        message = self.format(record)
        self.send_log_message(message, record.levelno)

    @async_to_sync
    async def send_log_message(self, message, level):
        channel_layer = get_channel_layer()
        await channel_layer.group_send(
            self.group, {
                "type": "notifier",
                "text": {
                    "log": {
                        "message": message,
                        "level": level,
                    }
                }
            }
        )


class StatusListener:
    __callback: Callable[..., bool] | None
    __sleep_duration: int
    __type: ListenerTypes | None
    __break_on_true: Callable[..., bool] | Event | None

    def __init__(self, vehicle: Vehicle):
        """
        Initialize the StatusListener.

        """

        self.event = Event()
        self.__cancel = Event()
        self.__vehicle = vehicle
        self.__callback = None
        self.__sleep_duration = 0
        self.__type = None
        self.broken = False
        self.__break_on_true = None


    def cancel(self):
        self.__cancel.set()

    def reset(self):
        self.__cancel.clear()

    def register(self, name: str, callback: Callable[..., bool], duration: int = 1,
                 type_: ListenerTypes = ListenerTypes.ATTRIBUTE_LISTENER, break_on_true: Optional[Union[Callable[..., bool], Event]] = None):
        self.__callback = callback
        self.__sleep_duration = duration
        self.__type = type_
        self.__break_on_true = break_on_true
        self.broken = False
        self.__add_listener(name)
        self.event.clear()

    def __call__(self, vehicle: Vehicle, name: str, value):
        if self.__callback is None:
            raise NotImplementedError("The Callback Function is not Implemented.")

        if self.__cancel.is_set():
            self.__remove_listener(name)
            self.event.set()

        if self.__callback(value):
            self.__remove_listener(name)
            time.sleep(self.__sleep_duration)
            self.event.set()
        elif self.check_break():
            self.__remove_listener(name)
            self.event.set()

    def __remove_listener(self, name: str):
        match self.__type:
            case ListenerTypes.ATTRIBUTE_LISTENER:
                self.__vehicle.remove_attribute_listener(name, self)
            case ListenerTypes.MESSAGE_LISTENER:
                self.__vehicle.remove_message_listener(name, self)

    def __add_listener(self, name: str):
        match self.__type:
            case ListenerTypes.ATTRIBUTE_LISTENER:
                self.__vehicle.add_attribute_listener(name, self)
            case ListenerTypes.MESSAGE_LISTENER:
                self.__vehicle.add_message_listener(name, self)

    def check_break(self):
        if self.__break_on_true is None:
            return False
        if isinstance(self.__break_on_true, Event):
            if self.__break_on_true.is_set():
                self.broken = True
                return True
            return False
        else:
            if self.__break_on_true():
                self.broken = True
                return True
            return False

class MissionQueue(Queue):
    def put(self, data, *args, **kwargs):
        if not isinstance(data, QueueCommand):
            data = QueueCommand(QueueCommandTypes.CMD, data)
        super().put(data, *args, **kwargs)

    def get(self, *args, **kwargs) -> QueueCommand:
        return super().get(*args, **kwargs)


# Functions
def get_distance_metres(location1: LocationGlobalRelative, location2: LocationGlobalRelative) -> float:
    dlat = location2.lat - location1.lat
    dlong = location2.lon - location1.lon
    return math.sqrt((dlat * dlat) + (dlong * dlong)) * 1.113195e5
