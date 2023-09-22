import logging
import math
import re
import time
import warnings
from collections import namedtuple
from threading import Event
from typing import NamedTuple, Type, Union

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from dronekit import LocationGlobalRelative

with warnings.catch_warnings():
    warnings.filterwarnings("ignore", category=FutureWarning)
    from coordinates.converter import convert_degrees_to_decimal


# Classes

## 32°21'21"
class GPSLocation(LocationGlobalRelative):
    def __init__(self, *args):
        lat = args[0]
        lon = args[1]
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
            (lat_dd, lon_dd) = float(lat), float(lon)
        super().__init__(lat_dd, lon_dd, float(args[2]))

    def export(self):
        return [self.lat, self.lon, self.alt]


class MissionCommand(namedtuple("MissionCommand", ("name", "arguments"))):
    TAKEOFF = "mission_cmd_takeoff"
    GOTO_WAYPOINT = "mission_cmd_goto_waypoint"
    SET_SERVO = "mission_cmd_set_servo"
    SET_NED_VELOCITY = "mission_cmd_set_ned_velocity"
    SET_AIRSPEED = "mission_cmd_set_airspeed"
    SET_YAW = "mission_cmd_set_yaw"
    TERMINATE = "mission_cmd_terminate"

    name: Union[TAKEOFF, GOTO_WAYPOINT, SET_SERVO, SET_NED_VELOCITY, SET_AIRSPEED, SET_YAW, TERMINATE]
    arguments: tuple

    # noinspection PyArgumentList
    def __new__(cls, name, *args):
        return super().__new__(cls, name, tuple(args))


class WaitEvents(NamedTuple):
    name: str
    message: str
    event: Type[Event]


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
                "type": "send.log",
                "text": {
                    "message": message,
                    "level": level,
                }
            }
        )


# Functions
def get_distance_metres(location1: LocationGlobalRelative, location2: LocationGlobalRelative) -> float:
    dlat = location2.lat - location1.lat
    dlong = location2.lon - location1.lon
    return math.sqrt((dlat * dlat) + (dlong * dlong)) * 1.113195e5
