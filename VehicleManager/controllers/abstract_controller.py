from abc import ABCMeta, abstractmethod

from dronekit import connect, Vehicle


class Controller(metaclass=ABCMeta):
    def __init__(self, connection_string, baudrate, model_instance=None):
        self.model_instance = model_instance
        self.baudrate = baudrate
        self.connection_string = connection_string
        self.vehicle = None

    def connect(self):
        self.vehicle: Vehicle = connect(self.connection_string, baud=self.baudrate)
        self._register_attr_listeners()

    @abstractmethod
    def _register_attr_listeners(self) -> None:
        pass
