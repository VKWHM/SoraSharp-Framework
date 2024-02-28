import logging
import time
from threading import Event
from typing import Never

from django.utils import timezone
from dronekit import LocationGlobalRelative, VehicleMode
from pymavlink import mavutil

from PluginManager.controller_plugin_interfaces import MissionPluginInterface
from VehicleManager.exceptions import ArmingError, MissionError
from VehicleManager.models import VehicleModel
from VehicleManager.notifiers.drone_notifier import DroneNotifier
from VehicleManager.planners.drone_planner import DroneMissionPlanner
from VehicleManager.schemas import (MissionCommand, MissionCommandTypes,
                                    WaitEvents)
from VehicleManager.utils import StatusListener, get_distance_metres
from .base_controller import BaseController

logger = logging.getLogger("VehicleManager.controller.drone_controller")


class DroneController(BaseController, MissionPluginInterface):
    notifier: DroneNotifier
    type = "drone"

    def __init__(self, connection_string: str, baudrate: int, model: VehicleModel):
        if getattr(self, 'initialized', False):
            return  # to prevent re-initialization
        self._ready_flags = (
            WaitEvents("attitude", "Waiting for attitude information...", Event()),
            WaitEvents("gps_0", "Waiting for GPS fix...", Event()),
        )
        self.notifier = DroneNotifier(f"vehicle_{model.pk}", self.pre_arm)
        super().__init__(connection_string, baudrate, model)

    def pre_arm(self, raise_error=True) -> bool | Never:
        if not self.vehicle.is_armable:
            if not raise_error:
                return False
            elif self.vehicle.mode == "INITIALISING":
                raise ArmingError("Safety switch is not in the correct position.")
            elif self.vehicle.gps_0.fix_type is not None and self.vehicle.gps_0.fix_type > 1:
                raise ArmingError("Waiting for GPS fix.")
            elif not self.vehicle._ekf_predposhorizabs:
                raise ArmingError("EKF Prediction Position Horizontal Absolute Error.")
        return super().pre_arm(raise_error)

    def _init_msg_HEARTBEAT(self, vehicle, _, m):
        if m.type == mavutil.mavlink.MAV_TYPE_GCS:
            return
        for flag in self._ready_flags:
            match flag:
                case ("armed", _, e):
                    e.set()
                    self.notifier.armed(vehicle.armed)
                case ("mode", _, e):
                    e.set()
                    self.available_modes = list(vehicle._mode_mapping.keys())
                    self.notifier.set("modes", self.available_modes, True)
                    self.notifier.mode(vehicle.mode)

        self.vehicle.remove_message_listener("HEARTBEAT", self._init_msg_HEARTBEAT)

    def _init_attr_attitude(self, *_):
        for flag in self._ready_flags:
            match flag:
                case ("attitude", _, e):
                    e.set()
                    break
        self.vehicle.remove_message_listener("attitude", self._init_attr_attitude)

    def _init_attr_gps_0(self, *_):
        for flag in self._ready_flags:
            match flag:
                case ("gps_0", _, e):
                    e.set()
                    break
        self.vehicle.remove_message_listener("gps_0", self._init_attr_gps_0)

    def _attr_mode(self, _, __, value: VehicleMode):
        if value.name != "GUIDED":
            if self.on_mission:
                self.logger.critical(f"Unexpected mode change to {value.name}.")
                self.on_mission = False
                self._listener.cancel()

    def _register_listeners(self):
        self._register_object_listeners(self, "init")
        self._register_object_listeners(self)
        self._register_object_listeners(self.notifier)
        logger.debug("listeners are registered.")

    @property
    def on_mission(self) -> bool:
        return self._start_event.is_set()

    @on_mission.setter
    def on_mission(self, value: bool):
        if value:
            self._start_event.set()
        else:
            self._start_event.clear()
        self.notifier.mission({
            "started": value,
        })

    @property
    def has_mission(self):
        return self._mission_plan is not None

    def start_mission(self) -> None:
        """
        Start executing the drone mission plan.

        Raises:
            MissionError: If any error occurs during mission execution.
        """
        location: LocationGlobalRelative
        mission: DroneMissionPlanner
        command: MissionCommand | None

        if not self.connected:
            raise MissionError("Vehicle is not connected.")

        if self.on_mission:  # type: ignore
            raise MissionError("You can't start the mission to the same vehicle at the same time.")

        if self.vehicle.mode != "GUIDED":
            raise MissionError("The vehicle must be in GUIDED mode.")

        if not self.vehicle.armed:
            raise MissionError("The vehicle must be armed.")

        if self._mission_plan is None:
            raise MissionError("The mission planner must be provided.")

        assert issubclass(self._mission_plan, DroneMissionPlanner), "Mission plan must inherit from DroneMissionPlanner"
        mission = self._mission_plan(self.vehicle, self.logger)

        self._listener = StatusListener(self.vehicle)
        command = next(mission, None)
        if command is None:
            raise MissionError("The Plan don't has any step functions.")
        if command.name != MissionCommandTypes.TAKEOFF:
            raise MissionError("First Command should be take off.")
        target_alt = command.arguments[0]
        self.notifier.mission({
            "step_info": f"Step {mission.current_step}: Taking off to {target_alt}",
            "total_steps": mission.steps,
            "current_step": mission.current_step,
            "takeoff_alt": target_alt,
        })
        self.model.last_takeoff = timezone.now()
        location = self.vehicle.location.global_relative_frame
        self.model.last_home_coordinates = (location.lat, location.lon, target_alt)
        self.model.save()
        try:
            self.on_mission = True
            if self.vehicle.system_status.state == "ACTIVE":
                self.logger.info("Vehicle is already in the air.")
                location = self.vehicle.location.global_relative_frame
                location.alt = target_alt
                self.vehicle.simple_goto(location)
                self.logger.info(f"Vehicle is going to {location.alt} meters.")
            else:
                self.logger.info(f"Vehicle is taking off to {target_alt} meters.")
                self.vehicle.simple_takeoff(target_alt)

            self._listener.register("location.global_relative_frame", (lambda value: abs(value.alt - target_alt) <= .5))
            self._listener.event.wait()
            self.notifier.mission({
                "step_info": f"Step {mission.current_step} completed!"
            })

            self.logger.info("Vehicle reached target altitude.")

            while (command := next(mission, None)) is not None:
                if not self.on_mission:
                    raise MissionError("Mission interrupted.")

                match command.name:
                    case MissionCommandTypes.GOTO_WAYPOINT:
                        location = command.arguments[0]
                        break_condition = None
                        self.notifier.mission({
                            "current_step": mission.current_step,
                            "step_info": f"Step {mission.current_step}: Go to lat:{location.lat:.4f} lon:{location.lon:.4f} alt:{location.alt:.2f}"
                        })
                        if callable(command.arguments[-1]) or isinstance(command.arguments[-1], Event):
                            break_condition = command.arguments[-1]
                            self.vehicle.simple_goto(*command.arguments[:-1])
                        else:
                            self.vehicle.simple_goto(*command.arguments)
                        self._listener.register("location.global_relative_frame",
                                                (lambda value: get_distance_metres(value, location) <= 2 and abs(
                                                    value.alt - location.alt) <= 2), 3, break_on_true=break_condition)
                        self.logger.info(
                            f"Vehicle is going to {location.lat}, {location.lon}, {location.alt} meters. The distance is {get_distance_metres(self.vehicle.location.global_relative_frame, location):.2f} meters.")
                        self._listener.event.wait()
                        if self._listener.broken:
                            self.vehicle.simple_goto(self.vehicle.location.global_relative_frame)
                            self.logger.warning(f"Step {mission.current_step} is canceled.")
                            mission.back()

                    case MissionCommandTypes.SET_YAW:
                        degree, relative = command.arguments
                        if relative:
                            degree += self.vehicle.heading
                            degree %= 360

                        self.notifier.mission({
                            "current_step": mission.current_step,
                            "step_info": f"Step {mission.current_step}: Turning {degree} degrees"
                        })
                        self._condition_yaw(degree)
                        self._listener.register("heading", (lambda value: abs(value - degree) <= 3))
                        self.logger.info(f"Vehicle is turning to {degree} degrees.")
                        self._listener.event.wait()

                    case MissionCommandTypes.SET_AIRSPEED:
                        self.vehicle.airspeed = command.arguments[0]
                        self.notifier.mission({
                            "current_step": mission.current_step,
                            "step_info": f"Step {mission.current_step}: Change air speed to {command.arguments[0]}"
                        })
                        self.logger.info(f"Vehicle airspeed is set to {self.vehicle.airspeed} m/s.")

                    case MissionCommandTypes.SET_NED_VELOCITY:
                        is_global = command.arguments[-1]
                        self.notifier.mission({
                            "current_step": mission.current_step,
                            "step_info": f"Step {mission.current_step}: {command.arguments[:3]} "
                                         f"{'Global' if is_global else 'Local'} Ned Velocity"
                        })
                        if is_global:
                            self._send_global_velocity(*command.arguments[:-1])
                        else:
                            self._send_ned_velocity(*command.arguments[:-1])
                        self.logger.info(f"Vehicle is moving to {command.arguments[:-1]} m/s.")

                    case MissionCommandTypes.SET_SERVO:
                        channel, pwm = command.arguments
                        self.notifier.mission({
                            "current_step": mission.current_step,
                            "step_info": f"Step {mission.current_step}: Set Servo on {channel} pin, {pwm} pwm"
                        })
                        self._set_servo(self._servos_pin[channel], pwm)
                        self.logger.info(f"Servo {channel} is set to {pwm}.")

                    case MissionCommandTypes.TERMINATE:
                        mode: VehicleMode = command.arguments[0]
                        self.notifier.mission({
                            "current_step": mission.current_step,
                            "step_info": f"Step {mission.current_step}: Switching to {mode.name} and terminate"
                        })
                        self.on_mission = False
                        self.vehicle.mode = mode
                        self.logger.debug(f"Misson is terminated.")
                        self.logger.info(f"Vehicle is switching to {mode.name} mode.")
                        break
                self.notifier.mission({
                    "step_info": f"Step {mission.current_step} completed!"
                })

            else:
                self.on_mission = False
                self.vehicle.mode = "RTL"
                self.logger.info(f"Mission is completed. Vehicle is returning to launch.")
            time.sleep(2)

        except (KeyboardInterrupt, Exception) as e:
            if isinstance(e, MissionError):
                raise e
            if self.vehicle.system_status.state in ("ACTIVE", "EMERGENCY", "CRITICAL"):
                if self.vehicle.mode != "LAND":
                    self.vehicle.mode = "RTL"
                elif isinstance(e, KeyboardInterrupt):
                    self.vehicle.mode = "RTL"
            self.on_mission = False
            raise MissionError(e)

    def cancel_mission(self):
        if self.on_mission:
            self.on_mission = False
            self._listener.cancel()
        self.vehicle.mode = "RTL"

    def _set_servo(self, channel, pwm_value):

        # Construct the MAVLink command to set servo output
        msg = self.vehicle.message_factory.command_long_encode(
            0, 0,  # target system, target component
            mavutil.mavlink.MAV_CMD_DO_SET_SERVO,  # command
            0,  # confirmation
            channel,  # servo number
            pwm_value,  # servo PWM value
            0, 0, 0, 0, 0)  # unused parameters

        # Send the MAVLink command
        self.vehicle.send_mavlink(msg)

    def _send_global_velocity(self, velocity_x, velocity_y, velocity_z, duration):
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
        msg = self.vehicle.message_factory.set_position_target_global_int_encode(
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
            self.vehicle.send_mavlink(msg)
            time.sleep(1)

    def _condition_yaw(self, heading, relative=False):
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
        msg = self.vehicle.message_factory.command_long_encode(
            0, 0,  # target system, target component
            mavutil.mavlink.MAV_CMD_CONDITION_YAW,  # command
            0,  # confirmation
            heading % 360,  # param 1, yaw in degrees
            0,  # param 2, yaw speed deg/s
            1,  # param 3, direction -1 ccw, 1 cw
            is_relative,  # param 4, relative offset 1, absolute angle 0
            0, 0, 0)  # param 5 ~ 7 not used
        # send command to vehicle
        self.vehicle.send_mavlink(msg)

    def _send_ned_velocity(self, velocity_x, velocity_y, velocity_z, duration):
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
        msg = self.vehicle.message_factory.set_position_target_local_ned_encode(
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
            self.vehicle.send_mavlink(msg)
            time.sleep(1)
