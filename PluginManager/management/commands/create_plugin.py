import os
import re
import shutil

from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.template.loader import render_to_string

from PluginManager import ABSOLUTE_PATH, PLUGINS_DIR
from PluginManager.types import PluginAppInfo
from SoraSharp import TYPE_CONTROL_HELPER, TYPE_MISSION_CONTROLLER, TYPES
from VehicleManager.models import VehicleTypes


# TODO: Save the plugin details in the database

class Command(BaseCommand):
    help = 'Automates the creation of a plugin for the PluginManager app'

    def add_arguments(self, parser):
        parser.add_argument('plugin_name', type=str, help='The name of the plugin')
        parser.add_argument('--author', type=str, help='Author of the plugin')
        parser.add_argument('--pversion', type=str, default="1.0.0v", help='Version number of the plugin')
        parser.add_argument('--description', type=str, help='Description of the plugin')
        parser.add_argument('--vehicle', choices=[type_.name for type_ in VehicleTypes.objects.all()], help=' '.join([
            "Choose the vehicle of plugin:",
            "(" + ', '.join([f"{type_.name}" for i, type_ in enumerate(VehicleTypes.objects.all())]) + ")",
        ]))
        parser.add_argument('--type', choices=[message[0] for message in TYPES], help=' '.join([
            "Choose the variant of plugin:",
            "(" + ', '.join([f"{message[1]}" for i, message in enumerate(TYPES)]) + ")",
        ]))

    def handle(self, *args, **options):
        plugin_name = options['plugin_name']
        author = options.get('author')
        version = options.get('pversion')
        description = options.get('description')
        plugin_type = options.get('type')
        plugin_vehicle = options.get('vehicle')
        plugin_dir = os.path.abspath(os.path.join(PLUGINS_DIR, plugin_name))
        if os.path.exists(plugin_dir):
            self.stdout.write(self.style.ERROR('There is a plugin with the same name. Choose a different name'))
            return

        if not plugin_type:
            plugin_type = int(input('\n'.join([
                "Choose the type of plugin:",
                '\n'.join([f"\t{i}. {message[1]}" for i, message in enumerate(TYPES)]),
                "Index: "
            ])) or 0)
        if not plugin_vehicle:
            while True:
                id_ = int(input('\n'.join([
                    "Choose the type of plugin:",
                    '\n'.join([f"\t{type_.id}. {type_.name.title()}" for type_ in VehicleTypes.objects.all()]),
                    "Index: "
                ])) or 0)
                try:
                    plugin_vehicle = VehicleTypes.objects.get(id=id_).name
                except:
                    ...
                else:
                    break
        else:
            plugin_vehicle = VehicleTypes.objects.get(name=plugin_vehicle).name
        if not author:
            author = input('Enter the author of the plugin: ').strip()
        if not description:
            description = input('Enter the description of the plugin: ').strip()

        details_file = os.path.join(plugin_dir, 'plugin_details.yaml')

        plugin_type = TYPES[int(plugin_type)][0] if isinstance(plugin_type, int) else plugin_type
        context: PluginAppInfo = {
            'plugin_type': plugin_type,
            'plugin_vehicle': plugin_vehicle,
            'plugin_name': f'"{plugin_name.replace("_", " ").title()}"',
            'plugin_appname': plugin_name,
            'author': f'"{author}"',
            'version': version,
            'description': '"' + description.replace('"', '\\"') + '"',
        }
        details_file_content = render_to_string('structures/details_template.pmt', context)

        # templates_dir = os.path.join(plugin_dir, 'templates')

        urls_file = os.path.join(plugin_dir, 'urls.py')
        urls_file_content = render_to_string('structures/urls_template.pmt', {"plugin_name": plugin_name})

        app_file = os.path.join(plugin_dir, 'apps.py')

        os.makedirs(plugin_dir)
        call_command('startapp', plugin_name, plugin_dir)
        if plugin_type == TYPE_MISSION_CONTROLLER:
            shutil.rmtree(os.path.join(plugin_dir, "migrations"))
            for file in ['admin.py', 'models.py', 'views.py', 'tests.py']:
                os.remove(os.path.join(plugin_dir, file))
            mission_file_name = os.path.join(plugin_dir, "mission.py")
            mission_file_content = render_to_string("structures/drone_mission_plan_template.pmt")
            with open(mission_file_name, 'w') as mission_file:
                mission_file.write(mission_file_content)
        elif plugin_type == TYPE_CONTROL_HELPER:
            # os.makedirs(templates_dir)
            shutil.unpack_archive(os.path.join(ABSOLUTE_PATH, "templates", "SSPFDevFiles.tgz"), plugin_dir)
            for file in ['admin.py', 'tests.py']:
                os.remove(os.path.join(plugin_dir, file))
            with (
                open(urls_file, 'w') as urls_file,
                open(os.path.join(plugin_dir, 'src', 'Main.js'), 'w') as script_file,
            ):
                urls_file.write(urls_file_content)
                script_file.write(render_to_string('structures/frontend_main_script.pmt', context))

        with (
            open(details_file, 'w') as details_file,
            # open(urls_file, 'w') as urls_file,
            open(app_file, 'r') as rfile,
        ):
            details_file.write(details_file_content)
            # urls_file.write(urls_file_content)
            content = rfile.read()
            new_content = re.sub(
                r"name = '(.*)'",
                f"name = 'PluginManager.plugins.{plugin_name}'",
                content
            )

        with open(app_file, 'w') as wfile:
            wfile.write(new_content)
        self.stdout.write(self.style.SUCCESS('Plugin created successfully!'))
