from typing import Callable

from dronekit import (Attitude, Battery, GPSInfo, LocationGlobalRelative,
                      VehicleMode)

from .base_notifier import BaseNotifier
from ..exceptions import ArmingError


class DroneNotifier(BaseNotifier):

    def __init__(self, group_name: str, pre_arm_checker: Callable):
        super().__init__(group_name)
        self._pre_arm_checker = pre_arm_checker

    def mission(self, m: dict):
        mission = self.get('mission')
        if mission is None:
            mission = m
        else:
            mission.update(m)
        self.set('mission', mission, True)

    def mode(self, mode: VehicleMode):
        self.set('mode', mode.name, True)

    def armed(self, armed: bool):
        self.set('armed', armed, True)

    def location(self, location: LocationGlobalRelative):
        self.set('location', {
            'lat': location.lat,
            'lon': location.lon,
            'alt': location.alt,
        })

    def attitude(self, attitude: Attitude):
        self.set('attitude', {
            'roll': attitude.roll,
            'pitch': attitude.pitch,
            'yaw': attitude.yaw,
        })

    def heading(self, heading: int):
        self.set('heading', heading)

    def airspeed(self, airspeed: float):
        self.set('airspeed', airspeed)

    def gps_0(self, gps: GPSInfo):
        self.set('gps_0', {
            'fix_type': gps.fix_type,
            'satellites_visible': gps.satellites_visible,
            'eph': gps.eph,
            'epv': gps.epv,
        })

    def battery(self, battery: Battery):
        self.set('battery', {
            'voltage': battery.voltage,
            'level': battery.level,
            'current': battery.current,
        })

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

    def readiness_notifier(self):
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
