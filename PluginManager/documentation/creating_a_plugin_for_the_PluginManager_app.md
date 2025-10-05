# Creating a Plugin for the PluginManager App

This guide covers the basic steps for creating plugins in the SoraSharp Framework.

## 1. Create a Normal Django App

Inside the `plugins` directory of the PluginManager app, create a new Django app. This app will serve as your plugin.

Follow the standard Django app structure, including files like `urls.py`, `models.py`, `views.py`, etc.

```bash
# Use the automated command
python manage.py create_plugin your_plugin_name
```

## 2. Configure the `__init__.py` File

Open the `__init__.py` file of your plugin app and add the necessary information about your plugin using the following format:

```python
from SoraSharp import TYPE_VEHICLE_CONTROLLER

INFORMATION = {
    'name': "Test Plugin",
    'author': "VKWHM",
    'version': '1.0.0v',
    'description': (
        "This Plugin Is Used to Test the PluginManager App"
    )
}

APP_NAME = "test_plugin"

TYPE = TYPE_VEHICLE_CONTROLLER
```

### Configuration Details

- **INFORMATION dictionary**: Replace the values with your plugin's details:
  - `name`: Display name of your plugin
  - `author`: Plugin developer name
  - `version`: Plugin version (semantic versioning recommended)
  - `description`: Brief description of plugin functionality

- **APP_NAME**: Set to the name of your plugin app (must match directory name)

- **TYPE**: Specify the plugin type:
  - `TYPE_VEHICLE_CONTROLLER` - For control helper plugins
  - `TYPE_MISSION_CONTROLLER` - For mission controller plugins

## 3. Add Templates

Create a `templates` directory within your plugin app:

```
your_plugin/
├── templates/
│   └── your_plugin/
│       ├── index.html
│       └── other_templates.html
```

Place all necessary template files inside the templates directory. These templates will be used to render the views of your plugin.

## 4. Create `urls.py` for the Plugin

Create a file named `urls.py` within your plugin app and import the `APP_NAME` from the `__init__.py` file to set the `app_name` for your plugin's URLs.

```python
from django.urls import path
from . import views
from .__init__ import APP_NAME

app_name = APP_NAME

urlpatterns = [
    path('example/', views.example_view, name='example'),
    # Add more URL patterns as needed
]
```

Replace `'example/'`, `views.example_view`, and `'example'` with the appropriate URL path, view function, and name for your plugin.

## Plugin Types

### Control Helper Plugins (`TYPE_VEHICLE_CONTROLLER`)

These plugins provide UI components and helper functions for vehicle control:

- Real-time data display widgets
- Control interface elements  
- Monitoring dashboards
- Custom control panels

### Mission Controller Plugins (`TYPE_MISSION_CONTROLLER`)

These plugins define autonomous flight missions:

- Waypoint-based missions
- Survey patterns
- Search and rescue operations
- Custom flight behaviors

## Automation

You can use the `create_plugin` management command to automate the initial setup:

```bash
python manage.py create_plugin my_plugin_name
```

This command will:
- Create the plugin directory structure
- Generate basic files (`__init__.py`, `urls.py`, `views.py`, etc.)
- Set up template directories
- Configure basic plugin metadata

## Next Steps

By following these steps, developers can create a plugin for the PluginManager app based on the provided rules. They can customize the plugin by adding their own functionality, views, and templates.

## Advanced Documentation

For mission controller plugins specifically, see the comprehensive guides:

- **[mission_plugin_development_guide.md](mission_plugin_development_guide.md)** - Complete guide for developing mission controller plugins with step-by-step examples, advanced features, and best practices
- **[mission_plugin_quick_reference.md](mission_plugin_quick_reference.md)** - Quick reference for common mission commands, patterns, and templates

These guides cover:
- Mission planning with `DroneMissionPlanner`
- Requirements validation with `DroneMissionRequirements`
- Step-based mission execution
- Dynamic waypoint generation
- Parallel mission operations
- Integration with VehicleManager system
- Real-world examples and troubleshooting

## Plugin Structure Example

```
my_plugin/
├── __init__.py          # Plugin metadata and configuration
├── urls.py             # URL routing
├── views.py            # Django views
├── models.py           # Database models (if needed)
├── mission.py          # Mission logic (for mission controllers)
├── templates/          # HTML templates
│   └── my_plugin/
│       └── index.html
├── static/             # CSS, JS, images
│   └── my_plugin/
├── tests.py            # Unit tests
└── apps.py            # Django app configuration
```

For detailed implementation examples, refer to the existing plugins in `PluginManager/plugins/` directory.