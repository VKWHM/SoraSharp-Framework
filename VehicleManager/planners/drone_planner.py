from __future__ import annotations

from abc import ABCMeta
from logging import Logger
from threading import Event, Thread
from types import GeneratorType
from typing import (Callable, List, Optional, Union, Never)

from dronekit import LocationGlobalRelative, VehicleMode

from VehicleManager.exceptions import MissionError
from VehicleManager.schemas import (MissionCommand, MissionCommandTypes,
                                    QueueCommand, QueueCommandTypes)
from VehicleManager.utils import DependencyInjector, MissionQueue


class DroneMissionPlanner(metaclass=ABCMeta):
    """
    Drone mission planner base class.
    """
    _di: DependencyInjector = DependencyInjector()
    _logger: Logger
    __func: List[str]
    __generator: GeneratorType | None
    __steps: int
    _queue: MissionQueue | None

    def __init__(self, vehicle, logger):
        self._di.register(vehicle, "vehicle")
        self._di.register(logger, "logger")
        self._logger = logger
        self.__generator = None
        self._queue = None

        def sort_funcs(name):
            try:
                return int(name.split("step_")[1])
            except ValueError:
                raise MissionError(f"Invalid step function name: {name}")

        self.__funcs = sorted(
            [func_name for func_name in dir(self) if func_name.startswith("step_")],
            reverse=True,
            key=sort_funcs,
        )
        self.__steps = len(self.__funcs)
        if not len(self.__funcs):
            raise MissionError("Any mission function not found.")

    @property
    def steps(self) -> int:
        """
        Get the number of steps in the mission.
        """
        return self.__steps

    @property
    def current_step(self):
        """
        Get the current step in the mission.
        """
        return self.__steps - len(self.__funcs)

    def back(self, step: int = 1) -> None:
        """
        Go back to the previous step.

        Args:
            step (int, optional): Number of steps to go back. Defaults to 1.
        """
        if self.__steps - len(self.__funcs) - step < 0:
            raise MissionError("Cannot go back.")
        self.__funcs.extend(
            sorted([func_name for func_name in dir(self) if func_name.startswith("step_")], reverse=True)[
            self.__steps - len(self.__funcs) - 1:self.__steps - len(self.__funcs) + step - 1]
        )
        self._logger.debug(f"Going back {step} step(s)...")

    def _handle_queue_command(self, command: QueueCommand) -> MissionCommand | Never:
        assert isinstance(command, QueueCommand), "Command must be a QueueCommand instance."
        match command.name:
            case QueueCommandTypes.CMD:
                assert isinstance(command.arguments[0], MissionCommand), "Command arguments must be a MissionCommand."
                return command.arguments[0]

            case QueueCommandTypes.FAILURE:
                self._queue = None
                assert isinstance(command.arguments[0], Exception), "Command arguments must be an Exception."
                raise command.arguments[0]

            case QueueCommandTypes.FINISH:
                self._queue = None

        return next(self)

    def _handle_mission_command(self, command: Union[QueueCommand, MissionCommand]) -> MissionCommand:
        if isinstance(command, QueueCommand) and command.name == QueueCommandTypes.INIT:
            thread = command.arguments[0]
            assert isinstance(thread, Thread), "Thread must be a Thread instance."
            thread.start()
            assert isinstance(self._queue, MissionQueue), "Queue must be a MissionQueue instance."
            command = self._queue.get()
            return self._handle_queue_command(command)

        assert isinstance(command, MissionCommand), "Command must be a MissionCommand instance."
        return command

    def _handle_generator_type(self) -> MissionCommand:
        try:
            return next(self.__generator)
        except StopIteration:
            self.__generator = None
            return next(self)

    def __next__(self) -> MissionCommand:
        """
        Get the next mission command.
        """
        if self.__generator is not None:
            return self._handle_generator_type()

        if isinstance(self._queue, MissionQueue):
            command = self._queue.get()
            return self._handle_queue_command(command)

        try:
            func = self._di.resolve(getattr(self, self.__funcs.pop()))
        except IndexError:
            raise StopIteration
        self._logger.debug(f"Calling step {self.__steps - len(self.__funcs)} function...")
        command = func()
        if isinstance(command, GeneratorType):
            self.__generator = command
            return self._handle_generator_type()

        return self._handle_mission_command(command)

    @classmethod
    def MISSION_QUEUE_DECORATOR(cls, func: Callable[..., None]) -> Callable[..., QueueCommand]:
        """
        Parallel mission function decorator. This decorator will run the mission function in a separate thread.
        The command putted in the queue will be executing concurrently.
        Args:
            func (Callable[[Queue], None]): Mission function.
        Note:
            The mission function must accept a `queue` argument.
        """

        def decorator(self, *args, **kwargs):
            self._queue = MissionQueue()

            def wrapper(queue: MissionQueue):
                try:
                    self._di.resolve(func)(self, queue, *args, **kwargs)
                except Exception as e:
                    queue.put(QueueCommand(QueueCommandTypes.FAILURE, e))
                finally:
                    queue.put(QueueCommand(QueueCommandTypes.FINISH, None))

            thread = Thread(target=wrapper, kwargs={"queue": self._queue})
            return QueueCommand(QueueCommandTypes.INIT, thread)

        return decorator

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
        return MissionCommand(MissionCommandTypes.TAKEOFF, float(altitude))

    def MISSION_CMD_GOTO_WAYPOINT(self, location: LocationGlobalRelative,
                                  airspeed: Optional[float | int] = None,
                                  break_condition: Optional[
                                      Union[Callable[..., bool], Event]] = None) -> MissionCommand:
        """
        Generate a goto waypoint mission command.

        Args:
            location (LocationGlobalRelative): Target location for the waypoint.
            airspeed (float|int, optional): Airspeed for the movement. Defaults to None.
            break_condition (Callable[..., bool] | Event, optional): Condition to break the mission. It can be a callable
                                                                    function or an Event. Defaults to None.

        Returns:
            MissionCommand: A named tuple containing mission command and its arguments.

        Raises:
            AssertionError: If the location is not a LocationGlobalRelative instance, or if the airspeed is not a float or int,
                            or if the break_condition is not a callable or Event.
        """
        assert isinstance(location, LocationGlobalRelative), "Location must be a LocationGlobalRelative instance."
        arguments = [location]
        if airspeed is not None:
            assert (isinstance(airspeed, float) or isinstance(airspeed, int)), "Airspeed must be a float or int."
            arguments.append(float(airspeed))
        if break_condition is not None:
            assert callable(break_condition) or isinstance(break_condition, Event), \
                "Break condition must be a callable or Event."
            if callable(break_condition):
                break_condition = self._di.resolve(break_condition)
            arguments.append(break_condition)
        return MissionCommand(MissionCommandTypes.GOTO_WAYPOINT, *arguments)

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
        return MissionCommand(MissionCommandTypes.SET_YAW, int(degree), bool(relative))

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
        return MissionCommand(MissionCommandTypes.SET_AIRSPEED, float(airspeed))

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
        return MissionCommand(MissionCommandTypes.SET_NED_VELOCITY, float(velocity_x), float(velocity_y),
                              float(velocity_z),
                              int(duration), bool(global_))

    @staticmethod
    def MISSION_CMD_SET_SERVO(channel: int, pwm_value: int) -> MissionCommand:
        """
        Generate a set Servo mission command.

        Args:
            channel (int): Channel number. Channel numbers automatically assigned to the first N servos in the
            parameter SERVO_FUNCTION. Defaults to 9. its value should be between 1 and 16.
            pwm_value (int): PWM value. its value should be between 1000 and 2000.
        Returns:
            MissionCommand: A named tuple containing mission command and its arguments.
        """
        assert isinstance(channel, int) and isinstance(pwm_value, int), "Channel and PWM value should be integer."
        return MissionCommand(MissionCommandTypes.SET_SERVO, channel, pwm_value)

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
        return MissionCommand(MissionCommandTypes.TERMINATE, mode)
