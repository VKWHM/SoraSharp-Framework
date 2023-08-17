from dronekit import Vehicle
from .abstract_controller import Controller


class DroneController(Controller):
    def _register_attr_listeners(self):
        for listener in filter(lambda m: m.startswith("_attr_"), dir(self)):
            attr_name = listener.replace("_attr_", "").replace("__", ".")
            self.vehicle.add_attribute_listener(attr_name, getattr(self, listener))
