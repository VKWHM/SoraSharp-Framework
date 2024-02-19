from typing import Callable

from dronekit import (Attitude, Battery, GPSInfo, LocationGlobalRelative,
                      VehicleMode)

from VehicleManager.exceptions import ArmingError
from .base_notifier import BaseNotifier


class DroneNotifier(BaseNotifier):
    """
    DroneNotifier is a subclass of BaseNotifier that provides methods for updating and notifying about various drone states.
    """

    def __init__(self, group_name: str, pre_arm_checker: Callable):
        """
        Initialize the DroneNotifier instance.

        Args:
            group_name (str): The name of the group to which notifications will be sent.
            pre_arm_checker (Callable): A function to check pre-arm conditions.
        """
        super().__init__(group_name)
        self._pre_arm_checker = pre_arm_checker

    def mission(self, m: dict):
        """
        Update the mission state and notify the group.

        Args:
            m (dict): The new mission state.
        """
        mission = self.get('mission')
        if mission is None:
            mission = m
        else:
            mission.update(m)
        self.set('mission', mission, True)

    def mode(self, mode: VehicleMode):
        """
        Update the mode state and notify the group.

        Args:
            mode (VehicleMode): The new mode state.
        """
        self.set('mode', mode.name, True)

    def armed(self, armed: bool):
        """
        Update the armed state and notify the group.

        Args:
            armed (bool): The new armed state.
        """
        self.set('armed', armed, True)

    def location(self, location: LocationGlobalRelative):
        """
        Update the location state and notify the group.

        Args:
            location (LocationGlobalRelative): The new location state.
        """
        self.set('location', {
            'lat': location.lat,
            'lon': location.lon,
            'alt': location.alt,
        })

    def attitude(self, attitude: Attitude):
        """
        Update the attitude state and notify the group.

        Args:
            attitude (Attitude): The new attitude state.
        """
        self.set('attitude', {
            'roll': attitude.roll,
            'pitch': attitude.pitch,
            'yaw': attitude.yaw,
        })

    def heading(self, heading: int):
        """
        Update the heading state and notify the group.

        Args:
            heading (int): The new heading state.
        """
        self.set('heading', heading)

    def airspeed(self, airspeed: float):
        """
        Update the airspeed state and notify the group.

        Args:
            airspeed (float): The new airspeed state.
        """
        self.set('airspeed', airspeed)

    def gps_0(self, gps: GPSInfo):
        """
        Update the gps_0 state and notify the group.

        Args:
            gps (GPSInfo): The new gps_0 state.
        """
        self.set('gps_0', {
            'fix_type': gps.fix_type,
            'satellites_visible': gps.satellites_visible,
            'eph': gps.eph,
            'epv': gps.epv,
        })

    def battery(self, battery: Battery):
        """
        Update the battery state and notify the group.

        Args:
            battery (Battery): The new battery state.
        """
        self.set('battery', {
            'voltage': battery.voltage,
            'level': battery.level,
            'current': battery.current,
        })

    def _readiness_notifier(self):
        if not self.get('armed'):
            try:
                pre_arm = self._pre_arm_checker()
            except ArmingError as e:
                self.set('readiness', {
                    'level': 1,
                    'msg': str(e),
                }, True)
                return
            if pre_arm:
                if self.get('mode') == 'GUIDED':
                    self.set('readiness', {
                        'level': 2,
                        'msg': 'ARM for start mission',
                    }, True)
                else:
                    self.set('readiness', {
                        'level': 2,
                        'msg': 'Waiting for GUIDED mode',
                    }, True)
                return
        else:
            match self.get('mode'):
                case 'RTL' | 'SMART_RTL':
                    self.set('readiness', {
                        'level': 2,
                        'msg': 'Returning to launch',
                    }, True)
                    return
                case 'LAND':
                    self.set('readiness', {
                        'level': 2,
                        'msg': 'Landing in progress',
                    }, True)
                    return
                case 'GUIDED':
                    if m := self.get('mission'):
                        if m.get('total_steps', -1) > m.get('current_step', -1):
                            self.set('readiness', {
                                'level': 3,
                                'msg': 'Mission in progress',
                            }, True)
                            return
                        if m.get('mission_plugin_id', -1) != -1:
                            self.set('readiness', {
                                'level': 3,
                                'msg': 'Ready to start mission',
                            }, True)
                            return
                    self.set('readiness', {
                        'level': 2,
                        'msg': 'Mission not loaded',
                    }, True)
                    return
                case _:  # AUTO, LOITER, etc
                    if m := self.get('mission'):
                        if m.get('total_steps', -1) > m.get('current_step', -1):
                            self.set('readiness', {
                                'level': 1,
                                'msg': 'Unexpected situation, mission paused.',
                            }, True)
                            return
                    self.set('readiness', {
                        'level': 1,
                        'msg': 'Waiting for GUIDED mode',
                    }, True)
                    return

    def _attr_attitude(self, _, __, value: Attitude):
        self.attitude(value)

    def _attr_heading(self, _, __, value: int):
        self.heading(value)

    def _attr_airspeed(self, _, __, value: float):
        self.airspeed(value)

    def _attr_gps_0(self, _, __, value: GPSInfo):
        self.gps_0(value)

    def _attr_battery(self, _, __, value: Battery):
        self.battery(value)

    def _attr_armed(self, _, __, value: bool):
        self.armed(value)

    def _attr_mode(self, _, __, value: VehicleMode):
        self.mode(value)

    def _attr_location__global_relative_frame(self, _, __, value: LocationGlobalRelative):
        self.location(value)

