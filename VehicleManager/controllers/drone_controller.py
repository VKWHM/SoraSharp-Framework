import logging
import time
from threading import Event

from django.utils import timezone
from dronekit import LocationGlobalRelative, VehicleMode, Battery, Attitude, GPSInfo, Vehicle
from pymavlink import mavutil

from PluginManager.models import Plugin
from SoraSharp import TYPE_DRONE_MISSION_CONTROLLER, TYPE_DRONE_PLUGIN
from VehicleManager.exceptions import ArmingError, MissionError
from VehicleManager.planners import DroneMissionPlanner
from VehicleManager.utils import (AttributeListener, MissionCommand,
                                  get_distance_metres)

from .abstract_controller import Controller

logger = logging.getLogger("VehicleManager")


class DroneController(Controller):

    def _register_attr_listeners(self):
        self._register_module_attr_listeners(self)
        drone_plugins = Plugin.objects.filter(is_enable=True,
                                              type__in=[TYPE_DRONE_PLUGIN, TYPE_DRONE_MISSION_CONTROLLER])
        for plugin in drone_plugins:
            module = plugin.get_module()
            self._register_module_attr_listeners(module)
        logger.debug("Attribute listeners are registered.")

    def _attr_location__global_relative_frame(self, vehicle: Vehicle, *args, **kwargs):
        self.broadcast_vehicle_status({
            'mode': vehicle.mode.name,
            'armed': vehicle.armed,
            'battery': vehicle.battery.__dict__,
            'location': vehicle.location.global_relative_frame.__dict__,
            'gps_0': vehicle.gps_0.__dict__,
            'airspeed': vehicle.airspeed,
            'heading': vehicle.heading,
            'attitude': vehicle.attitude.__dict__,
        })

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
        logger.debug("Vehicle is armable.")
        return True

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

    def _set_servo(self, channel, pwm_value):

        # Construct the MAVLink command to set servo output
        msg = self._vehicle.message_factory.command_long_encode(
            0, 0,  # target system, target component
            mavutil.mavlink.MAV_CMD_DO_SET_SERVO,  # command
            0,  # confirmation
            channel,  # servo number
            pwm_value,  # servo PWM value
            0, 0, 0, 0, 0)  # unused parameters

        # Send the MAVLink command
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
        mission: DroneMissionPlanner = self._mission_plan(self._vehicle)

        event = Event()
        attr_listener = AttributeListener(event)
        command = next(mission, None)
        if command is None:
            raise MissionError("The Plan don't has any step functions.")
        if command.name != MissionCommand.TAKEOFF:
            raise MissionError("First Command should be take off.")
        target_alt = command.arguments[0]
        self.model.last_takeoff = timezone.now()
        location: LocationGlobalRelative = self._vehicle.location.global_relative_frame
        self.model.last_home_coordinates = (location.lat, location.lon, target_alt)
        self.model.save()
        try:
            if self._vehicle.system_status.state == "ACTIVE":
                logger.info("Vehicle is already in the air.")
                location = self._vehicle.location.global_relative_frame
                location.alt = target_alt
                self._vehicle.simple_goto(location)
                logger.info(f"Vehicle is going to {location.alt} meters.")
            else:
                logger.info(f"Vehicle is taking off to {target_alt} meters.")
                self._vehicle.simple_takeoff(target_alt)

            attr_listener.callback = (lambda value: abs(value.alt - target_alt) <= .5)
            self._vehicle.add_attribute_listener("location.global_relative_frame", attr_listener)

            event.wait()
            logger.info("Vehicle reached target altitude.")

            while (command := next(mission, None)) is not None:
                event.clear()
                match command.name:
                    case MissionCommand.GOTO_WAYPOINT:
                        location: LocationGlobalRelative = command.arguments[0]

                        attr_listener.callback = (lambda value: get_distance_metres(value, location) <= 2)
                        self._vehicle.simple_goto(*command.arguments)
                        logger.info(f"Vehicle is going to {location.lat}, {location.lon}, {location.alt} meters.")

                        self._vehicle.add_attribute_listener("location.global_relative_frame", attr_listener)
                        event.wait()

                    case MissionCommand.SET_YAW:
                        degree, relative = command.arguments
                        if relative:
                            degree += self._vehicle.heading
                            degree %= 360

                        attr_listener.callback = (lambda value: abs(value - degree) <= 5)
                        self._condition_yaw(degree)
                        logger.info(f"Vehicle is turning to {degree} degrees.")

                        self._vehicle.add_attribute_listener("heading", attr_listener)
                        event.wait()

                    case MissionCommand.SET_AIRSPEED:
                        self._vehicle.airspeed = command.arguments[0]
                        logger.info(f"Vehicle airspeed is set to {self._vehicle.airspeed} m/s.")

                    case MissionCommand.SET_NED_VELOCITY:
                        is_global = command.arguments[-1]
                        if is_global:
                            self._send_global_velocity(*command.arguments[:-1])
                        else:
                            self._send_ned_velocity(*command.arguments[:-1])
                        logger.info(f"Vehicle is moving to {command.arguments[:-1]} m/s.")

                    case MissionCommand.SET_SERVO:
                        channel, pwm = command.arguments
                        self._set_servo(self._servos_pin[channel], pwm)
                        logger.info(f"Servo {channel} is set to {pwm}.")

                    case MissionCommand.TERMINATE:
                        mode: VehicleMode = command.arguments[0]
                        self._vehicle.mode = mode
                        logger.debug(f"Misson is terminated.")
                        logger.info(f"Vehicle is switching to {mode} mode.")
                        break

            else:
                self._vehicle.mode = "RTL"
                logger.debug(f"Misson is completed. Vehicle is returning to launch.")
                return

        except (KeyboardInterrupt, Exception) as e:
            if self._vehicle.system_status.state in ("ACTIVE", "EMERGENCY", "CRITICAL"):
                if self._vehicle.mode != "LAND":
                    self._vehicle.mode = "RTL"
                elif isinstance(e, KeyboardInterrupt):
                    self._vehicle.mode = "RTL"
            raise MissionError(e)
