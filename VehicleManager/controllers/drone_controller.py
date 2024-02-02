import logging
import time
from threading import Event
from typing import Callable

from asgiref.sync import async_to_sync
from django.utils import timezone
from dronekit import (Attitude, Battery, GPSInfo, LocationGlobalRelative,
                      VehicleMode)
from pymavlink import mavutil

from VehicleManager.exceptions import MissionError
from VehicleManager.planners import DroneMissionPlanner
from VehicleManager.schemas import MissionCommand, MissionCommandTypes
from VehicleManager.utils import StatusListener, get_distance_metres

from .base_controller import Controller

logger = logging.getLogger("VehicleManager.controller.drone_controller")


class DroneController(Controller):
    type = "drone"

    def _attr_attitude(self, _, __, value: Attitude):
        self._status.update({
            "attitude": value.__dict__,
        })

    def _attr_heading(self, _, __, value: int):
        self._status.update({
            "heading": value,
        })

    def _attr_airspeed(self, _, __, value: float):
        self._status.update({
            "airspeed": value,
        })

    def _attr_gps_0(self, _, __, value: GPSInfo):
        self._status.update({
            'gps_0': value.__dict__,
        })

    def _attr_battery(self, _, __, value: Battery):
        self._status['battery'].update(value.__dict__)

    def _parameter_batt_capacity(self, _, __, value: float):
        self._status['battery'].update({
            "capacity": value,
        })

    def _attr_armed(self, _, __, value: bool):
        self._status.update({
            "armed": value,
        })

    def _attr_mode(self, _, __, value: VehicleMode):
        self._status.update({
            "mode": value.name,
        })

    def _attr_location__global_relative_frame(self, _, __, value: LocationGlobalRelative):
        self._status.update({
            'location': value.__dict__,
        })

    def _register_listeners(self):
        self._register_object_listeners(self)
        # drone_plugins = Plugin.objects.filter(is_enable=True,
        #                                       type__in=[TYPE_DRONE_PLUGIN, TYPE_DRONE_MISSION_CONTROLLER])
        # for plugin in drone_plugins:
        #     module = plugin.get_module()
        #     self._register_object_listeners(module)
        logger.debug("listeners are registered.")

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
        async_to_sync(self._broadcast_mission_status)({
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
            async_to_sync(self._broadcast_mission_status)({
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
                        async_to_sync(self._broadcast_mission_status)({
                            "current_step": mission.current_step,
                            "step_info": f"Step {mission.current_step}: Go to lat:{location.lat:.4f} lon:{location.lon:.4f} alt:{location.alt:.2f}"
                        })
                        if isinstance(command.arguments[-1], Callable) or isinstance(command.arguments[-1], Event):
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

                        async_to_sync(self._broadcast_mission_status)({
                            "current_step": mission.current_step,
                            "step_info": f"Step {mission.current_step}: Turning {degree} degrees"
                        })
                        self._condition_yaw(degree)
                        self._listener.register("heading", (lambda value: abs(value - degree) <= 3))
                        self.logger.info(f"Vehicle is turning to {degree} degrees.")
                        self._listener.event.wait()

                    case MissionCommandTypes.SET_AIRSPEED:
                        self.vehicle.airspeed = command.arguments[0]
                        async_to_sync(self._broadcast_mission_status)({
                            "current_step": mission.current_step,
                            "step_info": f"Step {mission.current_step}: Change air speed to {command.arguments[0]}"
                        })
                        self.logger.info(f"Vehicle airspeed is set to {self.vehicle.airspeed} m/s.")

                    case MissionCommandTypes.SET_NED_VELOCITY:
                        is_global = command.arguments[-1]
                        async_to_sync(self._broadcast_mission_status)({
                            "current_step": mission.current_step,
                            "step_info": f"Step {mission.current_step}: {command.arguments[:3]} {'Global' if is_global else 'Local'} Ned Velocity"
                        })
                        if is_global:
                            self._send_global_velocity(*command.arguments[:-1])
                        else:
                            self._send_ned_velocity(*command.arguments[:-1])
                        self.logger.info(f"Vehicle is moving to {command.arguments[:-1]} m/s.")

                    case MissionCommandTypes.SET_SERVO:
                        channel, pwm = command.arguments
                        async_to_sync(self._broadcast_mission_status)({
                            "current_step": mission.current_step,
                            "step_info": f"Step {mission.current_step}: Set Servo on {channel} pin, {pwm} pwm"
                        })
                        self._set_servo(self._servos_pin[channel], pwm)
                        self.logger.info(f"Servo {channel} is set to {pwm}.")

                    case MissionCommandTypes.TERMINATE:
                        mode: VehicleMode = command.arguments[0]
                        async_to_sync(self._broadcast_mission_status)({
                            "current_step": mission.current_step,
                            "step_info": f"Step {mission.current_step}: Switching to {mode.name} and terminate"
                        })
                        self.vehicle.mode = mode
                        self.logger.debug(f"Misson is terminated.")
                        self.logger.info(f"Vehicle is switching to {mode.name} mode.")
                        break
                async_to_sync(self._broadcast_mission_status)({
                    "step_info": f"Step {mission.current_step} completed!"
                })

            else:
                self.vehicle.mode = "RTL"
                self.logger.info(f"Misson is completed. Vehicle is returning to launch.")
            time.sleep(2)
            self.on_mission = False

        except (KeyboardInterrupt, Exception) as e:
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
