from abc import ABCMeta, abstractmethod
from typing import List, NoReturn, Type, Union

from dronekit import LocationGlobalRelative, Vehicle, VehicleMode

from VehicleManager.exceptions import MissionPreparingError
from VehicleManager.utils import MissionCommand


class DroneMissionPlanner(metaclass=ABCMeta):

    def __init__(self, vehicle):
        self._vehicle: Vehicle = vehicle
        self._funcs: List[str] = [func_name for func_name in dir(self) if func_name.startswith("step_")]
        if not len(self._funcs):
            raise MissionPreparingError("Any mission function not found.")
        self._funcs.sort(reverse=True)

    def __next__(self) -> MissionCommand:
        try:
            func = getattr(self, self._funcs.pop())
        except IndexError:
            raise StopIteration
        result = func(self._vehicle)
        assert isinstance(result, MissionCommand)
        return result

    @abstractmethod
    def check_requirements(self, vehicle: Vehicle, error: Type[MissionPreparingError]) -> Union[None, NoReturn]:
        pass

    @staticmethod
    def MISSION_CMD_TAKEOFF(altitude: float | int) -> MissionCommand:
        """
        Generate a takeoff mission command.

        Args:
            altitude (float|int): Target altitude for takeoff.

        Returns:
            MissionCommand: A named tuple containing mission command and its arguments.
        """
        assert (isinstance(altitude, float) or isinstance(altitude, int)), "Altitude must be a float or int."
        return MissionCommand(MissionCommand.TAKEOFF, float(altitude))

    @staticmethod
    def MISSION_CMD_GOTO_WAYPOINT(location: LocationGlobalRelative, airspeed: float | int = None) -> MissionCommand:
        """
        Generate a goto waypoint mission command.

        Args:
            location (LocationGlobalRelative): Target location for the waypoint.
            airspeed (float|int, optional): Airspeed for the movement. Defaults to None.

        Returns:
            MissionCommand: A named tuple containing mission command and its arguments.
        """
        assert isinstance(location, LocationGlobalRelative), "Location must be a LocationGlobalRelative instance."
        if airspeed is not None:
            assert (isinstance(airspeed, float) or isinstance(airspeed, int)), "Airspeed must be a float or int."
            return MissionCommand(MissionCommand.GOTO_WAYPOINT, location, float(airspeed))
        return MissionCommand(MissionCommand.GOTO_WAYPOINT, location)

    @staticmethod
    def MISSION_CMD_SET_YAW(degree: int, relative: bool = False) -> MissionCommand:
        """
        Generate a set yaw mission command.

        Args:
            degree (int): Target yaw angle in degrees.
            relative (bool, optional): Whether the yaw is relative. You can set the `relative`
            parameter to `True` to set yaw relative to the current yaw heading. Defaults to False.

        Returns:
            MissionCommand: A named tuple containing mission command and its arguments.
        """
        assert isinstance(degree, int), "Degree must be an integer."
        assert isinstance(relative, bool), "Relative must be a boolean."
        degree %= 360
        return MissionCommand(MissionCommand.SET_YAW, int(degree), bool(relative))

    @staticmethod
    def MISSION_CMD_SET_AIRSPEED(airspeed: float | int) -> MissionCommand:
        """
        Generate a set airspeed mission command.

        Args:
            airspeed (float|int): Target airspeed.

        Returns:
            MissionCommand: A named tuple containing mission command and its arguments.
        """
        assert (isinstance(airspeed, float) or isinstance(airspeed, int)), "Airspeed must be a float or int."
        return MissionCommand(MissionCommand.SET_AIRSPEED, float(airspeed))

    @staticmethod
    def MISSION_CMD_SET_NED_VELOCITY(velocity_x: float | int, velocity_y: float | int, velocity_z: float | int,
                                     duration: int = 1,
                                     global_: bool = False) -> MissionCommand:
        """
        Generate a set NED velocity mission command.

        Args:
            velocity_x (float|int): Velocity in X direction.
            velocity_y (float|int): Velocity in Y direction.
            velocity_z (float|int): Velocity in Z direction.
            duration (int, optional): Duration of movement. Defaults to 1.
            global_ (bool, optional): Whether the velocity is in global frame. Defaults to False.

        Returns:
            MissionCommand: A named tuple containing mission command and its arguments.
        """
        assert (isinstance(velocity_x, float) or isinstance(velocity_x, int)), "Velocity X must be a float or int."
        assert (isinstance(velocity_z, float) or isinstance(velocity_z, int)), "Velocity Z must be a float or int."
        assert (isinstance(velocity_y, float) or isinstance(velocity_y, int)), "Velocity Y must be a float or int."
        assert isinstance(duration, int), "Duration must be an integer."
        assert isinstance(global_, bool), "Global must be a boolean."
        return MissionCommand(MissionCommand.SET_NED_VELOCITY, float(velocity_x), float(velocity_y), float(velocity_z),
                              int(duration), bool(global_))

    @staticmethod
    def MISSION_CMD_SET_SERVO(channel: int, pwm_value: int) -> MissionCommand:
        """
        Generate a set Servo mission command.

        Args:

        Returns:
            MissionCommand: A named tuple containing mission command and its arguments.
        """
        assert isinstance(channel, int) and isinstance(pwm_value, int), "Channel and PWM value should be integer."
        return MissionCommand(MissionCommand.SET_SERVO, channel, pwm_value)

    @staticmethod
    def MISSION_CMD_TERMINATE(mode: VehicleMode | str) -> MissionCommand:
        """
        Generate a mission termination command.

        Args:
            mode (VehicleMode|str): Vehicle mode to terminate to.

        Returns:
            MissionCommand: A named tuple containing mission command and its arguments.
        """
        if isinstance(mode, str):
            mode = VehicleMode(mode)
        assert isinstance(mode, VehicleMode), "Mode must be a VehicleMode instance or string."
        return MissionCommand(MissionCommand.TERMINATE, mode)
