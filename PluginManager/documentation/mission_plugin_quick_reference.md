# Mission Plugin Quick Reference

## Command Cheat Sheet

### Basic Commands
```python
# Takeoff
self.MISSION_CMD_TAKEOFF(altitude=20.0)

# Navigate to waypoint
self.MISSION_CMD_GOTO_WAYPOINT(location, airspeed=5.0)

# Set orientation
self.MISSION_CMD_SET_YAW(degree=90, relative=False)

# Set speed
self.MISSION_CMD_SET_AIRSPEED(airspeed=8.0)

# Landing/RTL
self.MISSION_CMD_TERMINATE("LAND")  # or "RTL"
```

### Advanced Commands
```python
# Velocity control
self.MISSION_CMD_SET_NED_VELOCITY(vx=2.0, vy=1.0, vz=0.5, duration=3)

# Servo control
self.MISSION_CMD_SET_SERVO(channel=9, pwm_value=1500)
```

## Plugin Structure Template

```
my_mission_plugin/
├── __init__.py          # Plugin metadata and type
├── mission.py           # Requirements and Plan classes
├── urls.py             # Django URL patterns
├── views.py            # Web interface views
├── tests.py            # Unit tests
└── templates/          # HTML templates
```

## Minimal Mission Plugin

### `__init__.py`
```python
from SoraSharp import TYPE_MISSION_CONTROLLER

INFORMATION = {
    'name': "Simple Survey",
    'author': "Developer Name", 
    'version': '1.0.0',
    'description': "Basic waypoint survey mission"
}

APP_NAME = "simple_survey"
TYPE = TYPE_MISSION_CONTROLLER
```

### `mission.py`
```python
from dronekit import LocationGlobalRelative
from VehicleManager.planners.drone_planner import DroneMissionPlanner
from VehicleManager.planners.drone_requirements import DroneMissionRequirements

class Requirements(DroneMissionRequirements):
    battery = 0.5  # 50% battery minimum
    
    fields = {
        "waypoint": {
            "name": "Target Waypoint",
            "type": LocationGlobalRelative,
            "required": True,
            "description": "Mission destination"
        },
        "altitude": {
            "name": "Flight Altitude", 
            "type": float,
            "required": True,
            "description": "Flight altitude in meters"
        }
    }

class Plan(DroneMissionPlanner):
    def step_1(self, logger):
        """Takeoff to mission altitude"""
        return self.MISSION_CMD_TAKEOFF(self.altitude)
    
    def step_2(self, logger):
        """Navigate to waypoint"""
        return self.MISSION_CMD_GOTO_WAYPOINT(self.waypoint)
    
    def step_3(self):
        """Return to launch"""
        return self.MISSION_CMD_TERMINATE("RTL")
```

## Step Function Patterns

### Single Command Step
```python
def step_N(self):
    return self.MISSION_CMD_TAKEOFF(20.0)
```

### Multi-Command Step (Generator)
```python
def step_N(self, logger):
    for waypoint in self.waypoints:
        logger.info(f"Going to {waypoint}")
        yield self.MISSION_CMD_GOTO_WAYPOINT(waypoint)
```

### Conditional Step
```python
def step_N(self, vehicle, logger):
    if vehicle.battery.level < 0.3:
        logger.warning("Low battery, returning home")
        return self.MISSION_CMD_TERMINATE("RTL")
    else:
        return self.MISSION_CMD_GOTO_WAYPOINT(self.next_waypoint)
```

## Common Field Types

```python
fields = {
    "location": {
        "name": "GPS Location",
        "type": LocationGlobalRelative,
        "required": True,
        "description": "Target coordinates"
    },
    "altitude": {
        "name": "Altitude",
        "type": float,
        "required": True, 
        "description": "Flight altitude in meters"
    },
    "speed": {
        "name": "Speed",
        "type": int,
        "required": False,
        "description": "Flight speed in m/s"
    },
    "pattern": {
        "name": "Flight Pattern",
        "type": str,
        "required": False,
        "description": "Mission pattern type"
    }
}
```

## Available Dependencies

These are automatically injected into step functions:

- `vehicle`: DroneKit vehicle object
- `logger`: Python logger instance

```python
def step_N(self, vehicle, logger):
    logger.info(f"Battery: {vehicle.battery.level}%")
    logger.info(f"Mode: {vehicle.mode.name}")
    return self.MISSION_CMD_TAKEOFF(20.0)
```

## Testing Commands

```bash
# Create plugin
python manage.py create_plugin my_mission_plugin

# Run tests
python manage.py test PluginManager.plugins.my_mission_plugin

# Install plugin
# Use PluginManager API or web interface
```

For complete documentation, see: `mission_plugin_development_guide.md`