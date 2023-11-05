from collections import namedtuple
from enum import Enum
from threading import Event, Thread
from typing import NamedTuple, Tuple


class ListenerTypes(Enum):
    MESSAGE_LISTENER = 0
    ATTRIBUTE_LISTENER = 1


class QueueCommandTypes(Enum):
    INIT = "init"
    CMD = "cmd"
    FAILURE = "failure"
    FINISH = "finish"


class MissionCommandTypes(Enum):
    TAKEOFF: str = "mission_cmd_takeoff"
    GOTO_WAYPOINT: str = "mission_cmd_goto_waypoint"
    SET_SERVO: str = "mission_cmd_set_servo"
    SET_NED_VELOCITY: str = "mission_cmd_set_ned_velocity"
    SET_AIRSPEED: str = "mission_cmd_set_airspeed"
    SET_YAW: str = "mission_cmd_set_yaw"
    TERMINATE: str = "mission_cmd_terminate"


class BaseCommand(namedtuple("BaseCommand", ("name", "arguments"))):

    # noinspection PyArgumentList
    def __new__(cls, name, *args):
        return super().__new__(cls, name, tuple(args))


class MissionCommand(BaseCommand):
    name: MissionCommandTypes
    arguments: tuple


class QueueCommand(BaseCommand):
    name: QueueCommandTypes
    arguments: Tuple[Thread | MissionCommand | Exception]


class WaitEvents(NamedTuple):
    name: str
    message: str
    event: Event

