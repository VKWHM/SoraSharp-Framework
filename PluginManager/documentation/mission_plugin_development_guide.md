# Mission Plugin Development Guide

This comprehensive guide covers developing mission controller plugins for the SoraSharp Framework. Mission controllers define autonomous flight plans that are executed by the VehicleManager system.

## Overview

Mission controller plugins extend the `DroneMissionPlanner` class and implement step-based execution sequences. They define:

- **Mission Requirements**: Prerequisites for mission execution (battery, capabilities, etc.)
- **Mission Fields**: User-configurable parameters for the mission
- **Step Functions**: Sequential mission commands executed by the drone

## Quick Start

### 1. Create Plugin Structure

Use the Django management command to create a new plugin:

```bash
python manage.py create_plugin my_mission_plugin
```

### 2. Configure Plugin Type

In your plugin's `__init__.py`, set the plugin type to mission controller:

```python
from SoraSharp import TYPE_MISSION_CONTROLLER

INFORMATION = {
    'name': "Custom Mission Plugin",
    'author': "Your Name",
    'version': '1.0.0',
    'description': "Description of your mission capabilities"
}

APP_NAME = "my_mission_plugin"
TYPE = TYPE_MISSION_CONTROLLER
```

### 3. Create Mission Module

Create `mission.py` in your plugin directory with the following structure:

```python
from dronekit import LocationGlobalRelative
from VehicleManager.planners.drone_planner import DroneMissionPlanner
from VehicleManager.planners.drone_requirements import DroneMissionRequirements

class Requirements(DroneMissionRequirements):
    # Define mission requirements
    pass

class Plan(DroneMissionPlanner):
    # Define mission execution plan
    pass
```

## Mission Requirements Class

The `Requirements` class validates prerequisites before mission execution.

### Basic Requirements

```python
class Requirements(DroneMissionRequirements):
    # Battery level (0.0-1.0, None to ignore)
    battery = 0.7  # Require 70% battery
    
    # Number of servos required (int, None to ignore)
    servo = 2  # Require 2 servos
    
    # Camera availability (bool, None to ignore)
    camera = True  # Require camera
    
    # Vehicle capabilities (dict, None to ignore)
    capabilities = {"gimbal": True}
    
    # Autopilot version requirement (str, None to ignore)
    autopilot_version = "4.0+"
```

### Mission Fields

Define user-configurable parameters using the `fields` dictionary:

```python
class Requirements(DroneMissionRequirements):
    fields = {
        "target_location": {
            "name": "Target Location",
            "type": LocationGlobalRelative,
            "required": True,
            "description": "Primary mission waypoint"
        },
        "altitude": {
            "name": "Flight Altitude",
            "type": float,
            "required": True,
            "description": "Mission altitude in meters"
        },
        "scan_pattern": {
            "name": "Scan Pattern",
            "type": str,
            "required": False,
            "description": "Pattern type: grid, circle, or line"
        }
    }
```

#### Field Types

- `LocationGlobalRelative`: GPS coordinates with altitude
- `float`, `int`: Numeric values
- `str`: Text input
- `bool`: Boolean checkbox
- Custom classes for complex data structures

## Mission Plan Class

The `Plan` class defines the mission execution sequence using step functions.

### Basic Structure

```python
class Plan(DroneMissionPlanner):
    def __init__(self, *args, **kwargs):
        # Initialize mission-specific data
        self.scan_radius = 50.0
        self.waypoint_count = 8
        super().__init__(*args, **kwargs)
    
    def step_1(self, logger, vehicle):
        """First step: Takeoff"""
        logger.info(f"Taking off to altitude: {self.altitude}")
        return self.MISSION_CMD_TAKEOFF(self.altitude)
    
    def step_2(self, logger):
        """Second step: Navigate to target"""
        logger.info("Moving to target location")
        return self.MISSION_CMD_GOTO_WAYPOINT(self.target_location)
    
    def step_3(self):
        """Final step: Land"""
        return self.MISSION_CMD_TERMINATE("LAND")
```

### Step Function Rules

1. **Naming**: Functions must start with `step_` followed by a number
2. **Execution Order**: Steps execute in ascending numerical order
3. **Dependencies**: Framework automatically injects `vehicle` and `logger` parameters
4. **Return Values**: Must return `MissionCommand` objects or generators

### Available Mission Commands

#### Basic Movement Commands

```python
# Takeoff to specified altitude
self.MISSION_CMD_TAKEOFF(altitude=20.0)

# Navigate to GPS waypoint
self.MISSION_CMD_GOTO_WAYPOINT(
    location=LocationGlobalRelative(lat, lon, alt),
    airspeed=5.0,  # Optional
    break_condition=some_condition  # Optional
)

# Set vehicle orientation
self.MISSION_CMD_SET_YAW(degree=90, relative=False)

# Set flight speed
self.MISSION_CMD_SET_AIRSPEED(airspeed=8.0)
```

#### Advanced Movement Commands

```python
# Direct velocity control (NED frame)
self.MISSION_CMD_SET_NED_VELOCITY(
    velocity_x=2.0,  # North
    velocity_y=1.0,  # East
    velocity_z=0.5,  # Down
    duration=3,      # Seconds
    global_=False    # Local frame
)

# Servo control for cameras/gimbals
self.MISSION_CMD_SET_SERVO(channel=9, pwm_value=1500)

# Mission termination
self.MISSION_CMD_TERMINATE("RTL")  # Return to launch
```

### Generator-Based Steps

For complex multi-waypoint sequences, use generators:

```python
def step_3(self, logger):
    """Multi-waypoint survey pattern"""
    waypoints = self.generate_survey_waypoints()
    
    for i, waypoint in enumerate(waypoints):
        logger.debug(f"Waypoint {i+1}/{len(waypoints)}")
        yield self.MISSION_CMD_GOTO_WAYPOINT(waypoint)
        
        # Optional camera trigger
        if i % 3 == 0:  # Every 3rd waypoint
            yield self.MISSION_CMD_SET_SERVO(channel=10, pwm_value=2000)
```

### Dynamic Step Generation

Create steps programmatically for data-driven missions:

```python
class Plan(DroneMissionPlanner):
    def __init__(self, *args, **kwargs):
        # Generate waypoints based on mission parameters
        self.waypoints = self.calculate_grid_pattern(
            self.area_corner1, self.area_corner2, self.grid_spacing
        )
        
        # Dynamically create step functions
        for i, waypoint in enumerate(self.waypoints):
            step_func = self.create_waypoint_step(waypoint)
            method = MethodType(step_func, self)
            setattr(self, f"step_{i+3}", method)  # Start after takeoff steps
        
        super().__init__(*args, **kwargs)
    
    @staticmethod
    def create_waypoint_step(waypoint):
        def step(self, logger):
            logger.info(f"Navigating to {waypoint.lat}, {waypoint.lon}")
            return self.MISSION_CMD_GOTO_WAYPOINT(waypoint)
        return step
```

## Advanced Features

### Parallel Mission Execution

Use the `MISSION_QUEUE_DECORATOR` for concurrent operations:

```python
class Plan(DroneMissionPlanner):
    @DroneMissionPlanner.MISSION_QUEUE_DECORATOR
    def step_2(self, queue, logger):
        """Parallel camera and navigation operations"""
        
        # Queue navigation commands
        waypoints = self.get_photo_waypoints()
        for waypoint in waypoints:
            queue.put(QueueCommand(
                QueueCommandTypes.CMD,
                self.MISSION_CMD_GOTO_WAYPOINT(waypoint)
            ))
        
        # Queue camera operations
        for i in range(len(waypoints)):
            queue.put(QueueCommand(
                QueueCommandTypes.CMD,
                self.MISSION_CMD_SET_SERVO(channel=9, pwm_value=2000)
            ))
```

### Break Conditions

Add conditional logic to interrupt mission steps:

```python
def step_4(self, vehicle, logger):
    """Conditional waypoint with battery check"""
    
    def battery_check():
        return vehicle.battery.level < 0.3  # Stop if battery < 30%
    
    return self.MISSION_CMD_GOTO_WAYPOINT(
        location=self.survey_point,
        break_condition=battery_check
    )
```

### Mission Navigation

Navigate between steps programmatically:

```python
def step_5(self, logger):
    """Error handling with step navigation"""
    try:
        result = self.execute_complex_operation()
        if not result.success:
            logger.warning("Operation failed, going back 2 steps")
            self.back(2)  # Return to step_3
        return self.MISSION_CMD_GOTO_WAYPOINT(self.next_waypoint)
    except Exception as e:
        logger.error(f"Critical error: {e}")
        return self.MISSION_CMD_TERMINATE("RTL")
```

## Complex Mission Example

Here's a complete example implementing an area mapping mission:

```python
from math import radians, cos, sin, sqrt, atan2
from types import MethodType
from dronekit import LocationGlobalRelative
from VehicleManager.planners.drone_planner import DroneMissionPlanner
from VehicleManager.planners.drone_requirements import DroneMissionRequirements

class Requirements(DroneMissionRequirements):
    battery = 0.8  # 80% battery required
    camera = True  # Camera required for mapping
    
    fields = {
        "area_corner1": {
            "name": "Area Corner 1",
            "type": LocationGlobalRelative,
            "required": True,
            "description": "First corner of mapping area"
        },
        "area_corner2": {
            "name": "Area Corner 2", 
            "type": LocationGlobalRelative,
            "required": True,
            "description": "Opposite corner of mapping area"
        },
        "flight_altitude": {
            "name": "Flight Altitude",
            "type": float,
            "required": True,
            "description": "Mapping altitude in meters"
        },
        "overlap_percentage": {
            "name": "Photo Overlap",
            "type": float,
            "required": False,
            "description": "Photo overlap percentage (default: 80%)"
        }
    }

class Plan(DroneMissionPlanner):
    def __init__(self, *args, **kwargs):
        # Calculate survey parameters
        self.overlap = getattr(self, 'overlap_percentage', 80.0) / 100.0
        self.grid_spacing = self.calculate_grid_spacing()
        self.survey_lines = self.generate_survey_lines()
        
        # Create dynamic survey steps
        for i, line in enumerate(self.survey_lines):
            step_func = self.create_survey_line_step(line)
            method = MethodType(step_func, self)
            setattr(self, f"step_{i+3}", method)
        
        super().__init__(*args, **kwargs)
    
    def calculate_grid_spacing(self):
        """Calculate optimal spacing based on altitude and overlap"""
        # Simplified calculation - real implementation would use camera FOV
        base_coverage = self.flight_altitude * 0.8  # meters
        return base_coverage * (1 - self.overlap)
    
    def generate_survey_lines(self):
        """Generate parallel survey lines across the area"""
        lines = []
        
        # Calculate number of lines needed
        area_width = self.calculate_distance(
            self.area_corner1.lat, self.area_corner1.lon,
            self.area_corner1.lat, self.area_corner2.lon
        )
        num_lines = int(area_width / self.grid_spacing) + 1
        
        # Generate waypoints for each line
        for i in range(num_lines):
            line_lat = self.interpolate_coordinate(
                self.area_corner1.lat, self.area_corner2.lat, 
                i / max(1, num_lines - 1)
            )
            
            start_point = LocationGlobalRelative(
                line_lat, self.area_corner1.lon, self.flight_altitude
            )
            end_point = LocationGlobalRelative(
                line_lat, self.area_corner2.lon, self.flight_altitude
            )
            
            # Alternate direction for efficient coverage
            if i % 2 == 0:
                lines.append((start_point, end_point))
            else:
                lines.append((end_point, start_point))
        
        return lines
    
    @staticmethod
    def create_survey_line_step(line):
        def step(self, logger):
            logger.info(f"Survey line: {line[0].lat:.6f} to {line[1].lat:.6f}")
            yield self.MISSION_CMD_GOTO_WAYPOINT(line[0])
            yield self.MISSION_CMD_SET_SERVO(channel=9, pwm_value=2000)  # Trigger camera
            yield self.MISSION_CMD_GOTO_WAYPOINT(line[1])
            yield self.MISSION_CMD_SET_SERVO(channel=9, pwm_value=1000)  # Stop camera
        return step
    
    def step_1(self, logger):
        """Takeoff and initial setup"""
        logger.info(f"Starting area mapping mission at {self.flight_altitude}m")
        logger.info(f"Survey area: {len(self.survey_lines)} lines with {self.overlap*100}% overlap")
        return self.MISSION_CMD_TAKEOFF(self.flight_altitude)
    
    def step_2(self, logger):
        """Navigate to survey start point"""
        start_point = self.survey_lines[0][0] if self.survey_lines else self.area_corner1
        logger.info("Moving to survey start position")
        return self.MISSION_CMD_GOTO_WAYPOINT(start_point)
    
    @staticmethod
    def calculate_distance(lat1, lon1, lat2, lon2):
        """Calculate distance between two GPS coordinates"""
        R = 6371000  # Earth radius in meters
        dlat = radians(lat2 - lat1)
        dlon = radians(lon2 - lon1)
        
        a = sin(dlat/2)**2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlon/2)**2
        c = 2 * atan2(sqrt(a), sqrt(1-a))
        return R * c
    
    @staticmethod
    def interpolate_coordinate(start, end, ratio):
        """Interpolate between two coordinates"""
        return start + (end - start) * ratio
```

## Integration and Testing

### Plugin Registration

The framework automatically discovers and registers plugins with:

- `TYPE = TYPE_MISSION_CONTROLLER` in `__init__.py`
- `Requirements` and `Plan` classes in `mission.py`

### Testing Mission Logic

Create unit tests in your plugin's `tests.py`:

```python
from django.test import TestCase
from dronekit import LocationGlobalRelative
from .mission import Requirements, Plan

class MissionTestCase(TestCase):
    def test_requirements_validation(self):
        requirements = Requirements()
        # Mock vehicle state and test validation
        
    def test_mission_planning(self):
        # Test mission plan generation
        plan = Plan()
        plan.area_corner1 = LocationGlobalRelative(-35.0, 149.0, 0)
        plan.area_corner2 = LocationGlobalRelative(-35.1, 149.1, 0)
        plan.flight_altitude = 50.0
        
        # Test step generation
        self.assertGreater(len(plan.survey_lines), 0)
```

## Troubleshooting

### Common Issues

1. **Step Function Not Found**: Ensure functions are named `step_N` with consecutive numbers
2. **Dependency Injection Errors**: Check parameter names match available dependencies
3. **Mission Command Errors**: Verify command parameters match expected types
4. **Requirements Validation Fails**: Check vehicle state matches requirement specifications

### Debug Mode

Enable detailed logging in your step functions:

```python
def step_1(self, logger):
    logger.debug(f"Vehicle mode: {self.vehicle.mode}")
    logger.debug(f"Battery level: {self.vehicle.battery.level}")
    logger.debug(f"GPS fix: {self.vehicle.gps_0.fix_type}")
    return self.MISSION_CMD_TAKEOFF(self.altitude)
```

This guide provides a comprehensive foundation for developing sophisticated mission controller plugins within the SoraSharp Framework. For additional examples and advanced patterns, examine the existing plugins in the `PluginManager/plugins/` directory.

