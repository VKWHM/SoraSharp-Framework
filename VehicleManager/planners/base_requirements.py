import copy
from abc import ABCMeta, abstractmethod
from typing import Any, Dict

from dronekit import Vehicle, LocationGlobalRelative

from VehicleManager.exceptions import MissionPreparingError
from VehicleManager.models import VehicleModel
from VehicleManager.utils import GPSLocation


class BaseRequirements(metaclass=ABCMeta):
    fields: Dict[str, Dict[str, Any]] = NotImplemented

    def __init__(self, vehicle: Vehicle, model: VehicleModel, plugin_id: int, raise_exception: bool = True):
        self.plugin_id = plugin_id
        self.vehicle = vehicle
        self.model = model
        self._raise_exception = raise_exception
        self.battery = getattr(self, "battery")
        self.servo = getattr(self, "servo")
        self.camera = getattr(self, "camera")
        self.capabilities = getattr(self, "capabilities")
        self.autopilot_version = getattr(self, "autopilot_version")

    @abstractmethod
    def check_requirements(self) -> bool:
        pass

    def _false(self, msg):
        if self._raise_exception:
            raise MissionPreparingError(msg)
        return False

    def check_battery(self):
        assert isinstance(self.battery, float), "Battery must be a float."
        assert 0 <= self.battery <= 100, "Battery must be between 0 and 100."
        max_vol = lambda vol: (vol // 3.27) * 4.2
        min_vol = lambda vol: (vol // 3.27) * 3.27
        vol = self.vehicle.battery.voltage
        percentage = (vol - min_vol(vol)) / (max_vol(vol) - min_vol(vol)) * 100
        if self.battery > percentage:
            return self._false("Battery level is not enough.")
        return True

    def _check_servo(self):
        assert isinstance(self.servo, int), "Servo must be a boolean."
        if not self.model.use_servo or self.servo != len(self.model.servo_pins):
            return self._false("The vehicle does not have a servo or servo count is not enough.")
        return True

    def _check_camera(self):
        assert isinstance(self.camera, bool), "Camera must be a boolean."
        if self.camera and not self.model.use_camera:
            return self._false("The vehicle does not have a camera.")

    def _check_capabilities(self):
        assert isinstance(self.capabilities, dict), "Capabilities must be a dictionary."
        for capabilities, value in self.capabilities.items():
            if capabilities not in self.vehicle.capabilities:
                return self._false(f"{capabilities} is not supported.")
            if self.vehicle.capabilities[capabilities] != value:
                return self._false(f"{capabilities} is not enabled.")
        return True

    def _check_autopilot_version(self):
        assert isinstance(self.autopilot_version, str), "Autopilot version must be a string."
        if self.vehicle.version != self.autopilot_version:
            return self._false(f"Autopilot version is not compatible.")
        return True

    def validate_fields(self, data: Dict[str, Dict[str, Any]]) -> Dict[str, Any]:
        """
        Validates the mission requirements fields. It checks if the provided fields are valid and match the expected types.
        If a field is invalid or does not match the expected type, a MissionPreparingError is raised.

        Args:
            data (Dict[str, Dict[str, Any]]): A dictionary containing the fields to be validated. Each key is a field name
                                               and the value is another dictionary containing the field's type and value.

        Returns:
            Dict[str, Any]: A dictionary containing the validated fields. Each key is a field name and the value is the
                            validated field value.

        Raises:
            KeyError: If a field is invalid or does not match the expected type.
        """
        results = {}
        for k, v in data.items():
            if k not in self.fields:
                raise KeyError(f"Invalid field: {k}")
            match v['type']:
                case "string":
                    results[k] = str(v.get('value', v.get('default')))
                case "number":
                    results[k] = float(v.get('value', v.get('default'))) if self.fields[k]['type'] == float else int(
                        v.get('value', v.get('default')))
                case "boolean":
                    assert isinstance(v.get('value', v.get('default')), bool), f"Field {k} must be a boolean."
                    results[k] = bool(v.get('value', v.get('default')))
                case "location_global_relative":
                    assert isinstance(v.get('value', v.get('default')), dict), f"Field {k} must be a dictionary."
                    value = v.get('value', v.get('default'))
                    results[k] = LocationGlobalRelative(
                        float(value['lat']),
                        float(value['lon']),
                        float(value['alt'])
                    )
                case "gps_location":
                    assert isinstance(v['value'], dict), f"Field {k} must be a dictionary."
                    value = v.get('value', v.get('default'))
                    results[k] = GPSLocation(
                        str(value['lat']),
                        str(value['lon']),
                        float(value['alt'])
                    )
        return results

    def parse_fields(self) -> Dict[str, Any]:
        """
        Retrieves the fields of the mission requirements. It checks if the fields are valid and match the expected types.
        If a field is invalid or does not match the expected type, a ValueError is raised.

        Returns:
            Dict[str, Any]: A dictionary containing the fields. Each key is a field name and the value is the
                            field's attributes including its type, name, description, and optional default value and required status.

        Raises:
            ValueError: If a field is invalid or does not match the expected type.
        """
        if self.fields is NotImplemented or self.fields is None or len(self.fields) == 0:
            return {}
        fields = copy.deepcopy(self.fields)
        for name, field in fields.items():
            assert isinstance(field, dict), "Field must be a dictionary."
            assert "type" in field, "Field must have a type."
            assert "name" in field, "Field must have a name."
            assert "description" in field, "Field must have a description."
            assert any(
                [field['type'] == t for t in [str, int, float, bool, LocationGlobalRelative, GPSLocation]]), \
                "Field type must be a string, integer, float, boolean, LocationGlobalRelative or GPSLocation."
            assert isinstance(field["name"], str), "Field name must be a string."
            assert isinstance(field["description"], str), "Field description must be a string."
            if field.get('required') is not None:
                assert isinstance(field["required"], bool), "Field required must be a boolean."
            if field.get('default') is not None:
                assert isinstance(field["default"], field["type"]), "Field default must be a field type."
            if field['type'] == LocationGlobalRelative:
                field['type'] = "location_global_relative"
                if field.get("default") is not None:
                    field["default"] = {
                        "lat": field["default"].lat,
                        "lon": field["default"].lon,
                        "alt": field["default"].alt
                    }
            elif field['type'] == GPSLocation:
                field['type'] = "gps_location"
                if field.get("default") is not None:
                    field["default"] = {
                        "lat": field["default"].lat,
                        "lon": field["default"].lon,
                        "alt": field["default"].alt
                    }
            elif field['type'] == bool:
                field['type'] = "boolean"
            elif field['type'] == int or field['type'] == float:
                field['type'] = "number"
            elif field['type'] == str:
                field['type'] = "string"
            else:
                raise ValueError(f"Invalid field type: {field['type']}")

        return fields
