from abc import ABCMeta, ABC
from logging import Logger
from typing import (Dict, Any, Never, Tuple, Self, Type)

from dronekit import Vehicle

from PluginManager.models import Plugin
from VehicleManager.exceptions import MissionPreparingError
from VehicleManager.models import VehicleModel
from VehicleManager.notifiers.base_notifier import BaseNotifier
from VehicleManager.planners.base_requirements import BaseRequirements
from VehicleManager.planners.drone_planner import DroneMissionPlanner
from VehicleManager.schemas import WaitEvents


class BaseControllerPluginInterface(ABC):
    instances: Dict[int, Self] = {}
    type: str = NotImplemented
    initialized: bool = False
    model: VehicleModel
    notifier: BaseNotifier
    group_name: str
    logger: Logger
    vehicle: Vehicle
    _connected: bool
    _ready_flags: Tuple[WaitEvents, ...]


class MissionPluginInterface(BaseControllerPluginInterface, metaclass=ABCMeta):
    """
    This class defines the interface for the mission plugin. It includes methods to set the mission plugin and the
    mission fields for the mission planner.
    """
    mission_acceptability = True
    _mission_plan: Type[DroneMissionPlanner] | None
    _mission_requirements: BaseRequirements | None
    __mission_plugin: Plugin | None

    def __init__(self):
        self._mission_requirements = None
        self._mission_plan = None
        self.__mission_plugin = None
        self.notifier.set("mission", {})
        super().__init__()

    def set_mission_plugin(self, plugin_id: int) -> Never | dict[str, Any] | None:
        """
        Set the mission plugin for the controller.
        Args:
            plugin_id (int): The id of the plugin.
        """
        if not self._connected:
            raise MissionPreparingError("The vehicle is not connected.")
        plugin = Plugin.objects.get(id=plugin_id)
        if plugin.vehicle.name != self.type:
            raise MissionPreparingError("The type of Mission is not compatible with Vehicle.")
        for flag in self._ready_flags:
            match flag:
                case ("parameters", msg, event) if not event.is_set():
                    self.logger.info(f"Require parameters for setting mission. {msg}")
                    event.wait()
        mission_module = getattr(plugin.get_module(), "mission")
        reg: BaseRequirements = mission_module.Requirements(self.vehicle, self.model, plugin.id)
        if reg.check_requirements():
            self.__mission_plugin = plugin
            if (fields := reg.parse_fields()) != {}:
                return fields
            self.__set_mission(reg, mission_module.Plan)
        return None

    def set_mission_fields(self, fields: dict[str, dict[str, Any]], plugin_id: int) -> bool:
        """
        Set the mission fields for the mission Planner.
        Args:
            fields (Dict[str, Dict[str, Any]]): The fields for the mission.
            plugin_id (int): The id of the plugin.
        """
        assert self.__mission_plugin is not None, "Set Mission Plugin first."
        if self.__mission_plugin.id != plugin_id:
            return False
        mission_module = getattr(self.__mission_plugin.get_module(), "mission")
        reg: BaseRequirements = mission_module.Requirements(self.vehicle, self.model, plugin_id)
        validated_data = reg.validate_fields(fields)
        self.__set_mission(reg, mission_module.Plan)
        for key, value in validated_data.items():
            setattr(self._mission_plan, key, value)
        return True

    def __set_mission(self, req: BaseRequirements, plan: Type[DroneMissionPlanner]):
        assert self.__mission_plugin is not None, "Set Mission Plugin first."
        self._mission_plan = plan
        self._mission_requirements = req
        notify_m = self.notifier.get("mission")
        notify_m.update({"mission_plugin_id": self.__mission_plugin.id})
        self.notifier.set("mission", notify_m, True)
        self.logger.info(f"Mission plugin {self.__mission_plugin} is set.")
