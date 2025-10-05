# VehicleManager Module

The VehicleManager module is the core vehicle control and mission management system of the SoraSharp Framework, providing comprehensive drone control, mission planning, real-time monitoring, and WebSocket-based communication.

## Overview

VehicleManager handles all aspects of vehicle operations including connection management, mission planning and execution, real-time telemetry monitoring, and bidirectional communication between the ground control system and autonomous vehicles. It's designed with a modular architecture that supports multiple vehicle types while currently focusing on drone operations.

## Architecture

### Core Components

- **Vehicle Models**: Database models for vehicle configuration and type management
- **Controller System**: Abstract base controller with vehicle-specific implementations
- **Mission Planning**: Step-based mission execution with dependency injection
- **Real-time Communication**: WebSocket consumers for live telemetry streaming
- **Notification System**: Event-driven status updates and alerts
- **API Interface**: RESTful endpoints for vehicle control and monitoring

## Features

### 🚁 Vehicle Management

- **Multi-Vehicle Support**: Manage multiple vehicles simultaneously with unique configurations
- **Vehicle Types**: Configurable vehicle types with controller associations
- **Connection Management**: Robust connection handling with automatic reconnection
- **Hardware Integration**: Camera, servo, and sensor configuration support

### 🎯 Mission Control

- **Step-Based Missions**: Sequential mission execution with dependency injection
- **Mission Planning**: Automated flight path planning and validation
- **Real-time Monitoring**: Live mission progress tracking and telemetry
- **Mission Cancellation**: Safe mission abort with return-to-home functionality

### 📡 Real-time Communication

- **WebSocket Integration**: Live bidirectional communication with vehicles
- **Telemetry Streaming**: Real-time vehicle status, position, and sensor data
- **Command & Control**: Immediate vehicle control through WebSocket commands
- **Multi-client Support**: Multiple users monitoring same vehicle simultaneously

### 🔧 Plugin Integration

- **Mission Plugin Interface**: Extensible mission plugin system
- **Controller Plugin Interface**: Vehicle controller plugins for different hardware
- **Dynamic Loading**: Runtime plugin discovery and loading

## Controller Architecture

### BaseController (Abstract)

The foundation class for all vehicle controllers:

```python
class BaseController(metaclass=ABCMeta):
    instances: dict[int, Self] = {}  # Singleton pattern per vehicle
    type: str                        # Controller type identifier
    model: VehicleModel             # Associated vehicle model
    notifier: BaseNotifier          # Status notification system
    vehicle: Vehicle                # DroneKit vehicle instance
```

#### Core Features

- **Singleton Pattern**: One controller instance per vehicle model
- **Connection Management**: Robust connect/disconnect with error handling
- **Arming Logic**: Pre-flight safety checks and arming procedures
- **Event System**: Thread-safe event handling for mission coordination
- **Logging Integration**: Centralized logging with WebSocket broadcasting

#### Abstract Methods

- `start_mission()`: Vehicle-specific mission execution
- `cancel_mission()`: Safe mission cancellation
- `_register_listeners()`: Vehicle telemetry listener setup

### DroneController

Drone-specific implementation extending BaseController:

```python
class DroneController(BaseController, MissionPluginInterface):
    type = "drone"
    notifier: DroneNotifier
```

#### Drone-Specific Features

- **GPS Integration**: GPS fix validation and coordinate tracking
- **Attitude Monitoring**: Real-time attitude and orientation data
- **Flight Mode Management**: Automatic flight mode transitions
- **Mission Execution**: Integration with DroneMissionPlanner
- **Safety Checks**: Extended pre-arm safety validation

#### Ready Flags System

```python
_ready_flags = (
    WaitEvents("attitude", "Waiting for attitude information...", Event()),
    WaitEvents("gps_0", "Waiting for GPS fix...", Event()),
    WaitEvents("armed", "Waiting for the vehicle to become armable...", Event()),
    WaitEvents("mode", "Waiting for the vehicle to enter a mode...", Event()),
    WaitEvents("parameters", "Waiting for parameter download...", Event()),
)
```

## Real-time Communication

### VehicleStatusConsumer

WebSocket consumer for real-time vehicle monitoring:

```python
class VehicleStatusConsumer(AsyncJsonWebsocketConsumer):
    # Authentication-required WebSocket connection
    # Real-time telemetry streaming
    # Command reception and processing
```

#### Connection Flow

1. User authentication validation
2. Vehicle controller verification
3. Group subscription for vehicle updates
4. Real-time telemetry streaming

#### Message Types

- **Status Updates**: Vehicle state, position, battery, sensors
- **Mission Progress**: Current step, completion percentage
- **Alerts**: Safety warnings, errors, critical events
- **Commands**: Mode changes, mission control commands

### Notification System

Event-driven notification architecture:

#### DroneNotifier

```python
class DroneNotifier(BaseNotifier):
    # GPS position updates
    # Flight mode changes
    # Battery status monitoring
    # Mission progress notifications
```

## API Endpoints

### Vehicle Management

| Endpoint | Method | Description | Access |
|----------|--------|-------------|---------|
| `/vehicles/` | GET | List all vehicles | Authenticated |
| `/vehicles/` | POST | Create new vehicle | Superuser |
| `/vehicles/{id}/` | GET | Get vehicle details | Authenticated |
| `/vehicles/{id}/` | PUT | Update vehicle | Superuser |
| `/vehicles/{id}/` | DELETE | Delete vehicle | Superuser |

### Vehicle Control

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/vehicles/{id}/control/` | POST | Send control commands |
| `/vehicles/{id}/mission/` | POST | Mission management |
| `/vehicles/{id}/connect/` | POST | Connect to vehicle |
| `/vehicles/{id}/disconnect/` | POST | Disconnect from vehicle |

### Control Commands

```json
// Pre-arm safety check
{"command": "is_armable"}

// Arm the vehicle
{"command": "arm"}

// Change flight mode
{"command": "mode", "data": "GUIDED"}

// Start mission with plugin
{"command": "mission", "data": {"plugin": "flight_indicators"}}

// Cancel current mission
{"command": "cancel"}
```

## Safety Features

### Pre-arm Checks

- GPS fix validation (3D fix required)
- EKF (Extended Kalman Filter) health monitoring
- Battery voltage validation
- Sensor calibration verification
- Safety switch position check

### Mission Safety

- Automatic mission abort on communication loss

### Error Handling

- **VehicleConnectionError**: Connection establishment failures
- **ArmingError**: Pre-arm safety check failures
- **MissionError**: Mission planning and execution errors
- **MissionPreparingError**: Mission preparation failures

## Integration Points

### PluginManager Integration

- Mission plugin loading and execution
- Plugin-specific mission step implementations
- Dynamic mission plan generation

### SoraSharp Integration

- User authentication for vehicle access
- Permission-based vehicle control
- Audit logging for all vehicle operations

### Frontend Integration

- React component for vehicle status display
- Real-time telemetry visualization
- Mission planning interface

## Configuration

## Testing

The module includes comprehensive tests for:

- Vehicle model operations and validation
- Controller connection and mission management
- WebSocket communication and authentication
- Mission planning and execution
- API endpoint functionality

### Running Tests

```bash
python manage.py test VehicleManager.tests
```

---

The VehicleManager module provides the robust foundation for safe, efficient, and scalable autonomous vehicle operations within the SoraSharp Framework, enabling everything from simple teleoperation to complex autonomous missions.

