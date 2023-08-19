import time
from abc import ABCMeta
from typing import Never, List, Tuple

from dronekit import Vehicle, LocationGlobalRelative, VehicleMode
from threading import Event

from pymavlink import mavutil

from VehicleManager.utils import get_distance_metres
from SoraSharp import TYPE_DRONE_MISSION_CONTROLLER, TYPE_DRONE_PLUGIN
from PluginManager.models import Plugin
from .abstract_controller import Controller
from .exceptions import ArmingError, MissionNotFoundError, MissionError

MISSION_CMD_TAKEOFF = "mission_cmd_takeoff"
MISSION_CMD_GOTO_WAYPOINT = "mission_cmd_goto_waypoint"
MISSION_CMD_SET_SERVO = "mission_cmd_set_servo"
MISSION_CMD_SET_NED_VELOCITY = "mission_cmd_set_ned_velocity"
MISSION_CMD_SET_AIRSPEED = "mission_cmd_set_airspeed"
MISSION_CMD_SET_YAW = "mission_cmd_set_yaw"
MISSION_CMD_TERMINATE = "mission_cmd_terminate"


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


class DroneController(Controller):

    def _register_attr_listeners(self):
        self._register_module_attr_listeners(self)
        drone_plugins = Plugin.objects.filter(is_enable=True,
                                              type__in=[TYPE_DRONE_PLUGIN, TYPE_DRONE_MISSION_CONTROLLER])
        for plugin in drone_plugins:
            module = plugin.get_module()
            self._register_module_attr_listeners(module)

    def check_is_armable(self):
        """
        Check if the vehicle is armable.

        Raises:
            ArmingError: If the vehicle is not armable due to safety checks.
        """
        if not self._vehicle.is_armable:
            if self._vehicle.mode == "INITIALISING":
                raise ArmingError("Safety switch is not in the correct position.")
            if self._vehicle.gps_0.fix_type is not None and self._vehicle.gps_0.fix_type > 1:
                raise ArmingError("Waiting for GPS fix.")
            if not self._vehicle._ekf_predposhorizabs:
                raise ArmingError("EKF Prediction Position Horizontal Absolute Error.")
        return True

    def send_global_velocity(self, velocity_x, velocity_y, velocity_z, duration):
        """
        Move vehicle in direction based on specified velocity vectors.

        This uses the SET_POSITION_TARGET_GLOBAL_INT command with type mask enabling only
        velocity components
        (http://dev.ardupilot.com/wiki/copter-commands-in-guided-mode/#set_position_target_global_int).

        Note that from AC3.3 the message should be re-sent every second (after about 3 seconds
        with no message the velocity will drop back to zero). In AC3.2.1 and earlier the specified
        velocity persists until it is canceled. The code below should work on either version
        (sending the message multiple times does not cause problems).

        See the above link for information on the type_mask (0=enable, 1=ignore).
        At time of writing, acceleration and yaw bits are ignored.
        """
        msg = self._vehicle.message_factory.set_position_target_global_int_encode(
            0,  # time_boot_ms (not used)
            0, 0,  # target system, target component
            mavutil.mavlink.MAV_FRAME_GLOBAL_RELATIVE_ALT_INT,  # frame
            0b0000111111000111,  # type_mask (only speeds enabled)
            0,  # lat_int - X Position in WGS84 frame in 1e7 * meters
            0,  # lon_int - Y Position in WGS84 frame in 1e7 * meters
            0,  # alt - Altitude in meters in AMSL altitude(not WGS84 if absolute or relative)
            # altitude above terrain if GLOBAL_TERRAIN_ALT_INT
            velocity_x,  # X velocity in NED frame in m/s
            velocity_y,  # Y velocity in NED frame in m/s
            velocity_z,  # Z velocity in NED frame in m/s
            0, 0, 0,  # afx, afy, afz acceleration (not supported yet, ignored in GCS_Mavlink)
            0, 0)  # yaw, yaw_rate (not supported yet, ignored in GCS_Mavlink)

        # send command to vehicle on 1 Hz cycle
        for x in range(0, duration):
            self._vehicle.send_mavlink(msg)
            time.sleep(1)

    def send_ned_velocity(self, velocity_x, velocity_y, velocity_z, duration):
        """
        Move vehicle in direction based on specified velocity vectors and
        for the specified duration.

        This uses the SET_POSITION_TARGET_LOCAL_NED command with a type mask enabling only
        velocity components
        (http://dev.ardupilot.com/wiki/copter-commands-in-guided-mode/#set_position_target_local_ned).

        Note that from AC3.3 the message should be re-sent every second (after about 3 seconds
        with no message the velocity will drop back to zero). In AC3.2.1 and earlier the specified
        velocity persists until it is canceled. The code below should work on either version
        (sending the message multiple times does not cause problems).

        See the above link for information on the type_mask (0=enable, 1=ignore).
        At time of writing, acceleration and yaw bits are ignored.
        """
        msg = self._vehicle.message_factory.set_position_target_local_ned_encode(
            0,  # time_boot_ms (not used)
            0, 0,  # target system, target component
            mavutil.mavlink.MAV_FRAME_LOCAL_NED,  # frame
            0b0000111111000111,  # type_mask (only speeds enabled)
            0, 0, 0,  # x, y, z positions (not used)
            velocity_x, velocity_y, velocity_z,  # x, y, z velocity in m/s
            0, 0, 0,  # x, y, z acceleration (not supported yet, ignored in GCS_Mavlink)
            0, 0)  # yaw, yaw_rate (not supported yet, ignored in GCS_Mavlink)

        # send command to vehicle on 1 Hz cycle
        for x in range(0, duration):
            self._vehicle.send_mavlink(msg)
            time.sleep(1)

    def condition_yaw(self, heading, relative=False):
        """
        Send MAV_CMD_CONDITION_YAW message to point vehicle at a specified heading (in degrees).

        This method sets an absolute heading by default, but you can set the `relative` parameter
        to `True` to set yaw relative to the current yaw heading.

        By default the yaw of the vehicle will follow the direction of travel. After setting
        the yaw using this function there is no way to return to the default yaw "follow direction
        of travel" behaviour (https://github.com/diydrones/ardupilot/issues/2427)

        For more information see:
        http://copter.ardupilot.com/wiki/common-mavlink-mission-command-messages-mav_cmd/#mav_cmd_condition_yaw
        """
        if relative:
            is_relative = 1  # yaw relative to direction of travel
        else:
            is_relative = 0  # yaw is an absolute angle
        # create the CONDITION_YAW command using command_long_encode()
        msg = self._vehicle.message_factory.command_long_encode(
            0, 0,  # target system, target component
            mavutil.mavlink.MAV_CMD_CONDITION_YAW,  # command
            0,  # confirmation
            heading % 360,  # param 1, yaw in degrees
            0,  # param 2, yaw speed deg/s
            1,  # param 3, direction -1 ccw, 1 cw
            is_relative,  # param 4, relative offset 1, absolute angle 0
            0, 0, 0)  # param 5 ~ 7 not used
        # send command to vehicle
        self._vehicle.send_mavlink(msg)

    def start_mission(self):
        """
        Start executing the drone mission plan.

        Raises:
            MissionError: If any error occurs during mission execution.
        """
        if self._vehicle.mode != "GUIDED":
            raise MissionError("The vehicle must be in GUIDED mode.")

        if not self._vehicle.armed:
            raise MissionError("The vehicle must be armed.")

        if self._mission_plan is None:
            raise MissionError("The mission planner must be provided.")

        assert issubclass(self._mission_plan, DroneMissionPlanner), "Mission plan must inherit from DroneMissionPlanner"
        mission = self._mission_plan(self._vehicle)

        event = Event()
        attr_listener = AttributeListener(event)
        try:
            takeoff_cmd, alt = next(mission)
            if takeoff_cmd != MISSION_CMD_TAKEOFF:
                raise MissionError("First Command should be take off.")
            if self._vehicle.system_status.state == "ACTIVE":
                location = self._vehicle.location.global_relative_frame
                location.alt = alt
                self._vehicle.simple_goto(location)
            else:
                self._vehicle.simple_takeoff(alt)

            attr_listener.callback = (lambda value: abs(value.alt - alt) <= .5)
            self._vehicle.add_attribute_listener("location.global_relative_frame", attr_listener)

            event.wait()

            while (cmd := next(mission, None)) is not None:
                event.clear()
                if cmd[0] == MISSION_CMD_GOTO_WAYPOINT:
                    location: LocationGlobalRelative = cmd[1]

                    attr_listener.callback = (lambda value: get_distance_metres(value, location) <= 2)
                    self._vehicle.simple_goto(*cmd[1:])

                    self._vehicle.add_attribute_listener("location.global_relative_frame", attr_listener)
                    event.wait()

                elif cmd[0] == MISSION_CMD_SET_YAW:
                    degree, relative = cmd[1:]
                    if relative:
                        degree += self._vehicle.heading
                        degree %= 360

                    attr_listener.callback = (lambda value: abs(value - degree) <= 5)
                    self.condition_yaw(degree)

                    self._vehicle.add_attribute_listener("heading", attr_listener)
                    event.wait()

                elif cmd[0] == MISSION_CMD_SET_AIRSPEED:
                    self._vehicle.airspeed = cmd[1]

                elif cmd[0] == MISSION_CMD_SET_NED_VELOCITY:
                    is_global = cmd[-1]
                    if is_global:
                        self.send_global_velocity(*cmd[1:-1])
                    else:
                        self.send_ned_velocity(*cmd[1:-1])

                elif cmd[0] == MISSION_CMD_TERMINATE:
                    mode: VehicleMode = cmd[1]
                    self._vehicle.mode = mode
                    break

            else:
                self._vehicle.mode = "RTL"
                return

        except Exception as e:
            if self._vehicle.system_status.state == "ACTIVE" and self._vehicle.mode != "LAND":
                self._vehicle.mode = "RTL"
            raise MissionError("Error: " + str(e))


class DroneMissionPlanner(metaclass=ABCMeta):
    MISSION_CMD_SET_SERVO = "mission_cmd_set_servo"

    @staticmethod
    def MISSION_CMD_TAKEOFF(altitude: float | int) -> Tuple:
        """
        Generate a takeoff mission command.

        Args:
            altitude (float|int): Target altitude for takeoff.

        Returns:
            Tuple: A tuple containing mission command and its arguments.
        """
        assert (isinstance(altitude, float) or isinstance(altitude, int)), "Altitude must be a float or int."
        return MISSION_CMD_TAKEOFF, float(altitude)

    @staticmethod
    def MISSION_CMD_GOTO_WAYPOINT(location: LocationGlobalRelative, airspeed: float | int = None) -> Tuple:
        """
        Generate a goto waypoint mission command.

        Args:
            location (LocationGlobalRelative): Target location for the waypoint.
            airspeed (float|int, optional): Airspeed for the movement. Defaults to None.

        Returns:
            Tuple: A tuple containing mission command and its arguments.
        """
        assert isinstance(location, LocationGlobalRelative), "Location must be a LocationGlobalRelative instance."
        if airspeed is not None:
            assert (isinstance(airspeed, float) or isinstance(airspeed, int)), "Airspeed must be a float or int."
            return MISSION_CMD_GOTO_WAYPOINT, location, float(airspeed)
        return MISSION_CMD_GOTO_WAYPOINT, location

    @staticmethod
    def MISSION_CMD_SET_YAW(degree: int, relative: bool = False) -> Tuple:
        """
        Generate a set yaw mission command.

        Args:
            degree (int): Target yaw angle in degrees.
            relative (bool, optional): Whether the yaw is relative. You can set the `relative`
            parameter to `True` to set yaw relative to the current yaw heading. Defaults to False.

        Returns:
            Tuple: A tuple containing mission command and its arguments.
        """
        assert isinstance(degree, int), "Degree must be an integer."
        assert isinstance(relative, bool), "Relative must be a boolean."
        degree %= 360
        return MISSION_CMD_SET_YAW, int(degree), bool(relative)

    @staticmethod
    def MISSION_CMD_SET_AIRSPEED(airspeed: float | int) -> Tuple:
        """
        Generate a set airspeed mission command.

        Args:
            airspeed (float|int): Target airspeed.

        Returns:
            Tuple: A tuple containing mission command and its arguments.
        """
        assert (isinstance(airspeed, float) or isinstance(airspeed, int)), "Airspeed must be a float or int."
        return MISSION_CMD_SET_AIRSPEED, float(airspeed)

    @staticmethod
    def MISSION_CMD_SET_NED_VELOCITY(velocity_x: float | int, velocity_y: float | int, velocity_z: float | int,
                                     duration: int = 1,
                                     global_: bool = False) -> Tuple:
        """
        Generate a set NED velocity mission command.

        Args:
            velocity_x (float|int): Velocity in X direction.
            velocity_y (float|int): Velocity in Y direction.
            velocity_z (float|int): Velocity in Z direction.
            duration (int, optional): Duration of movement. Defaults to 1.
            global_ (bool, optional): Whether the velocity is in global frame. Defaults to False.

        Returns:
            Tuple: A tuple containing mission command and its arguments.
        """
        assert (isinstance(velocity_x, float) or isinstance(velocity_x, int)), "Velocity X must be a float or int."
        assert (isinstance(velocity_z, float) or isinstance(velocity_z, int)), "Velocity Z must be a float or int."
        assert (isinstance(velocity_y, float) or isinstance(velocity_y, int)), "Velocity Y must be a float or int."
        assert isinstance(duration, int), "Duration must be an integer."
        assert isinstance(global_, bool), "Global must be a boolean."
        return MISSION_CMD_SET_NED_VELOCITY, float(velocity_x), float(velocity_y), float(velocity_z), int(
            duration), bool(global_)

    @staticmethod
    def MISSION_CMD_TERMINATE(mode: VehicleMode | str) -> Tuple:
        """
        Generate a mission termination command.

        Args:
            mode (VehicleMode|str): Vehicle mode to terminate to.

        Returns:
            Tuple: A tuple containing mission command and its arguments.
        """
        if isinstance(mode, str):
            mode = VehicleMode(mode)
        assert isinstance(mode, VehicleMode), "Mode must be a VehicleMode instance or string."
        return MISSION_CMD_TERMINATE, mode

    def __init__(self, vehicle):
        self._vehicle: Vehicle = vehicle
        self._funcs: List[str] = list(filter(lambda m: m.startswith("step_"), dir(self)))
        if not len(self._funcs):
            raise MissionNotFoundError("Any mission function not found.")
        self._funcs.sort(reverse=True)

    def __next__(self) -> Tuple | Never:
        try:
            func = getattr(self, self._funcs.pop())
        except IndexError:
            raise StopIteration
        return func(self._vehicle)
