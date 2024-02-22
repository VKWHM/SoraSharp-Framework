from abc import ABCMeta
from typing import Any, Dict, Optional

from .base_requirements import BaseRequirements


class DroneMissionRequirements(BaseRequirements, metaclass=ABCMeta):
    """
    This class defines the requirements for a drone mission. It includes attributes such as battery level,
    servo count, camera availability, vehicle capabilities, autopilot version, and mission-specific fields.
    It also provides methods to validate these requirements and parse the mission fields.
    """
    battery: Optional[float] = NotImplemented
    servo: Optional[int] = NotImplemented
    camera: Optional[bool] = NotImplemented
    capabilities: Optional[Dict[str, Any]] = NotImplemented
    autopilot_version: Optional[str] = NotImplemented

    def check_requirements(self) -> bool:
        for option in ["battery", "servo", "camera", "capabilities", "autopilot_version"]:
            if not getattr(self, option) is NotImplemented:
                if not getattr(self, option) is None:
                    if not getattr(self, f"_check_{option}")():
                        return False
        return True
