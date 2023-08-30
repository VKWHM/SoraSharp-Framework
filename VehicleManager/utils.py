import math
import re
import time
import warnings
from collections import namedtuple
from threading import Event
from typing import NamedTuple, Type, Union

from dronekit import LocationGlobalRelative, Vehicle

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


class AttributeListener:
    def __init__(self, event: Event, sleep_duration: int = 1):
        """
        Initialize the AttributeListener.

        Args:
            event (Event): Event object to signal completion.
            sleep_duration (int, optional): Duration to sleep before setting the event. Defaults to 1.
        """
        self.callback = None
        self.event = event
        self.sleep_duration = sleep_duration

    def __call__(self, vehicle: Vehicle, attr_name: str, value):
        if self.callback is None:
            raise NotImplementedError("The Callback Function is not Implemented.")
        if self.callback(value):
            vehicle.remove_attribute_listener(attr_name, self)
            time.sleep(self.sleep_duration)
            self.event.set()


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


# Functions
def get_distance_metres(location1: LocationGlobalRelative, location2: LocationGlobalRelative) -> float:
    dlat = location2.lat - location1.lat
    dlong = location2.lon - location1.lon
    return math.sqrt((dlat * dlat) + (dlong * dlong)) * 1.113195e5
