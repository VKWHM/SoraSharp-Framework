from math import atan2, degrees, radians, sin, sqrt
from types import MethodType

from dronekit import LocationGlobalRelative

from VehicleManager.planners.drone_planner import (
    DroneMissionPlanner,
)
from VehicleManager.planners.drone_requirements import (
    DroneMissionRequirements,
)


def calculate_distance_haversine(
    x1, x2
):  # Haversine formula (https://en.wikipedia.org/wiki/Haversine_formula)
    # Radius of the Earth in meters
    R = 6371000.0

    # Convert from degrees to radians
    x1_rad = radians(x1)
    x2_rad = radians(x2)

    # Calculate the differences
    dx = x2_rad - x1_rad

    # Haversine formula simplified for distance
    a = sin(dx / 2) ** 2
    c = 2 * atan2(sqrt(a), sqrt(1 - a))

    # Calculate the distance along one axis
    distance = R * c

    return distance


def add_distance_to_degree(degree, distance):
    # Radius of the Earth in meters
    R = 6371000.0

    # Convert latitude from degrees to radians
    x_rad = radians(degree)

    # Calculate the angular distance
    angular_distance = distance / R

    # Calculate the new latitude
    new_x_rad = x_rad + angular_distance

    # Convert the new latitude back to degrees
    new_degree = degrees(new_x_rad)

    return new_degree


def camera_width_of_view(alt):
    return alt


class Requirements(DroneMissionRequirements):
    """
    This class is used to check the requirements for the mission.
    If attributes are None, the requirements will be ignored.
    """

    battery = (
        None  # This is a float value between 0 and 1 to check the battery percentage.
    )
    servo = None  # This is an integer value to check the number of servos required.
    camera = None  # This is a boolean value to check if the vehicle has a camera.
    capabilities = (
        None  # This is a dictionary to check the capabilities of the vehicle.
    )
    autopilot_version = None  # This is a string value to check the autopilot version.
    fields = {
        "location1": {
            "name": "First Point",
            "type": LocationGlobalRelative,
            "required": True,
            "description": "The first point of the rectangle.",
        },
        "location2": {
            "name": "Second Point",
            "type": LocationGlobalRelative,
            "required": True,
            "description": "The second point of the rectangle.",
        },
        "altitude": {
            "name": "Altitude",
            "type": float,
            "required": True,
            "description": "The Altitude of the mission.",
        },
    }


class Plan(DroneMissionPlanner):
    """
    This class represents a drone mission plan using step_ functions.
    Each step_ function defines a specific action or command to be executed in sequence.
    Auto wiring dependencies:
        - vehicle (Vehicle): Dronekit vehicle object.
        - logger (Logger): Logger object.
    Note: The step_ functions return mission commands that will be executed in order.
    """

    def __init__(self, *args, **kwargs):
        rectangle_x = calculate_distance_haversine(
            self.location1.lat, self.location2.lat
        )
        rectangle_y = calculate_distance_haversine(
            self.location1.lon, self.location2.lon
        )
        camera_w = camera_width_of_view(self.altitude)
        self.cycle_number = int(rectangle_x // camera_w)
        if self.location1.lat > self.location2.lat:
            self.distance = -camera_w
        else:
            self.distance = camera_w
        self.waypoints = [
            (
                LocationGlobalRelative(
                    add_distance_to_degree(self.location1.lat, self.distance * i),
                    self.location1.lon if i % 2 == 1 else self.location2.lon,
                    self.altitude,
                ),
                LocationGlobalRelative(
                    add_distance_to_degree(self.location1.lat, self.distance * i),
                    self.location2.lon if i % 2 == 1 else self.location1.lon,
                    self.altitude,
                ),
            )
            for i in range(1, self.cycle_number + 1)
        ]
        count = 3
        for waypoint in self.waypoints:
            step = self.make_env_setter(waypoint)
            method = MethodType(step, self)
            setattr(self, f"step_{count}", method)
            count += 1
        super().__init__(*args, **kwargs)

    @staticmethod
    def make_env_setter(waypoint):
        def step(self, logger):
            logger.debug(f"Current Cycle: {self.cycle_number}")
            yield self.MISSION_CMD_GOTO_WAYPOINT(waypoint[0])
            yield self.MISSION_CMD_GOTO_WAYPOINT(waypoint[1])
            self.cycle_number -= 1

        return step

    def step_1(self, logger):
        """
        The step_1 function will always return a MISSION_CMD_TAKEOFF command.
        """
        logger.info(f"The First Point of Rectangle: {self.location1}")
        logger.info(f"The Second Point of Rectangle: {self.location2}")
        logger.info(f"Cycle Numbers through the Rectangle: {self.cycle_number}")
        return self.MISSION_CMD_TAKEOFF(self.altitude)

    def step_2(self):
        location = self.location1
        location.alt = self.altitude
        location.lat = add_distance_to_degree(location.lat, self.distance / 2)
        return self.MISSION_CMD_GOTO_WAYPOINT(self.location1)
