# PluginManager

A powerful plugin system for the SoraSharp Framework that enables dynamic extension of drone control capabilities through modular plugins.

## Overview

The PluginManager provides a comprehensive plugin architecture that allows developers to create and integrate custom functionality into the SoraSharp drone control system. It supports two primary plugin types:

- **Mission Controller Plugins** - Define autonomous flight missions and waypoint sequences
- **Control Helper Plugins** - Provide UI components and control interface extensions

## Features

### Core Capabilities

- **Dynamic Plugin Discovery** - Automatically detects and registers new plugins
- **Type-Safe Plugin System** - Enforces plugin interfaces and validation
- **Database-Driven Management** - Persistent plugin configuration and state
- **REST API Integration** - Full CRUD operations via REST endpoints
- **Hot-Swappable Plugins** - Enable/disable plugins without system restart
- **Migration Support** - Automatic database schema management for plugins

### Plugin Types

#### Mission Controller (`TYPE_MISSION_CONTROLLER`)

Mission controller plugins define autonomous flight behaviors using the framework's mission planning system:

```python
from VehicleManager.planners.drone_planner import DroneMissionPlanner

class Plan(DroneMissionPlanner):
    def step_1(self):
        return self.MISSION_CMD_TAKEOFF(20.0)
    
    def step_2(self):
        return self.MISSION_CMD_GOTO_WAYPOINT(self.target_location)
```

#### Control Helper (`TYPE_VEHICLE_CONTROLLER`)  

Control helper plugins provide UI components and interface extensions:

```python
# Real-time flight indicators, custom dashboards, monitoring widgets
```

## Architecture

### Directory Structure

```
PluginManager/
├── models.py              # Plugin data models
├── views.py               # REST API endpoints
├── serializers.py         # API serialization
├── urls.py               # URL routing
├── apps.py               # Django app configuration
├── management/           # Management commands
│   └── commands/
│       └── create_plugin.py
├── plugins/              # Plugin directory
│   ├── helpful/          # Example mission controller
│   └── flight_indicators/# Example control helper
├── templates/            # Plugin scaffolding templates
├── utils/               # Plugin utilities
│   ├── app_installer.py # Dynamic app installation
│   └── plugin_utils.py  # Plugin discovery and management
└── documentation/       # Comprehensive guides
    ├── creating_a_plugin_for_the_PluginManager_app.md
    ├── mission_plugin_development_guide.md
    └── mission_plugin_quick_reference.md
```

### Data Models

#### Plugin Model

```python
class Plugin(models.Model):
    app_name = models.SlugField(unique=True)
    information = models.ForeignKey(PluginInfo)
    is_enable = models.BooleanField(default=False)
    is_migrated = models.BooleanField(default=False)
    type = models.CharField(choices=TYPES)
    vehicle = models.ForeignKey(VehicleTypes)
    python_path = models.CharField(max_length=100)
    file = models.FileField(upload_to='plugins/')
```

#### PluginInfo Model

```python
class PluginInfo(models.Model):
    name = models.CharField(max_length=100)
    author = models.CharField(max_length=100)
    version = models.CharField(max_length=20)
    description = models.TextField()
```

## Plugin Development

### Mission Controller Development

Mission controllers implement autonomous flight behaviors using a step-based execution model:

```python
class Plan(DroneMissionPlanner):
    def step_1(self, logger):
        """Takeoff step"""
        logger.info("Taking off...")
        return self.MISSION_CMD_TAKEOFF(self.altitude)
    
    def step_2(self, vehicle, logger):
        """Navigation step with vehicle state check"""
        if vehicle.battery.level < 0.3:
            logger.warning("Low battery, aborting mission")
            return self.MISSION_CMD_TERMINATE("RTL")
        return self.MISSION_CMD_GOTO_WAYPOINT(self.waypoint)
```

#### Available Mission Commands

- `MISSION_CMD_TAKEOFF(altitude)` - Takeoff to specified altitude
- `MISSION_CMD_GOTO_WAYPOINT(location, airspeed, break_condition)` - Navigate to GPS waypoint
- `MISSION_CMD_SET_YAW(degree, relative)` - Set vehicle orientation
- `MISSION_CMD_SET_AIRSPEED(airspeed)` - Set flight speed
- `MISSION_CMD_SET_NED_VELOCITY(vx, vy, vz, duration)` - Direct velocity control
- `MISSION_CMD_SET_SERVO(channel, pwm_value)` - Servo control
- `MISSION_CMD_TERMINATE(mode)` - Mission termination

### Control Helper Development

Control helpers provide UI components and interface extensions:

```python
# Django views for custom control interfaces
def control_view(request):
    return render(request, 'my_plugin/control.html', context)

# WebSocket consumers for real-time data
class ControlConsumer(WebsocketConsumer):
    def receive(self, text_data):
        # Handle real-time control commands
        pass
```

## Plugin Examples

### Example Plugins Included

#### 1. `helpful` - Mission Controller

- **Type**: Mission Controller
- **Function**: Rectangular area scanning with automatic waypoint generation
- **Features**: Dynamic step creation, haversine distance calculations
- **Use Case**: Aerial mapping and survey operations

#### 2. `flight_indicators` - Control Helper  

- **Type**: Control Helper
- **Function**: Real-time flight data display components
- **Features**: React-based UI, WebPack build system, Tailwind CSS
- **Use Case**: Enhanced pilot interface and monitoring

## Configuration

### Plugin Configuration File (`plugin_details.yaml`)

```yaml
information:
  name: "Plugin Name"
  author: "Author Name"
  version: "1.0.0"
  description: "Plugin description"

app_name: "plugin_app_name"
type: "mission_controller"  # or "control_helper"
vehicle: "Drone"  # Vehicle type name
```

### Requirements Validation

Mission controllers can specify vehicle requirements:

```python
class Requirements(DroneMissionRequirements):
    battery = 0.8          # Minimum battery level (80%)
    servo = 2              # Required servo count
    camera = True          # Camera required
    capabilities = {       # Vehicle capabilities
        "gimbal": True,
        "obstacle_avoidance": False
    }
    autopilot_version = "4.0+"  # Minimum autopilot version
```

## Security

### Access Control

- **Superuser Required**: All plugin management operations require superuser privileges
- **Plugin Isolation**: Plugins run in isolated Django app contexts
- **Validation**: Strict type checking and requirement validation
- **Safe Defaults**: Plugins disabled by default, explicit enablement required

## Documentation

### Comprehensive Guides

- **[Plugin Creation Guide](documentation/creating_a_plugin_for_the_PluginManager_app.md)** - Step-by-step plugin development
- **[Mission Plugin Development Guide](documentation/mission_plugin_development_guide.md)** - Advanced mission controller development
- **[Quick Reference](documentation/mission_plugin_quick_reference.md)** - Command reference and templates

## Contributing

1. Fork the repository
2. Create a feature branch
3. Implement your plugin or enhancement
4. Add comprehensive tests
5. Update documentation
6. Submit a pull request

## License

This module is part of the SoraSharp Framework and is licensed under the MIT License. See the project root LICENSE file for details.

