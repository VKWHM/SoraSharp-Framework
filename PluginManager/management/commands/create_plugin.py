import os
import re

from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.template.loader import render_to_string

from PluginManager import PLUGINS_DIR
from PluginManager.types import PluginAppInfo
from SoraSharp import TYPES


class Command(BaseCommand):
    help = 'Automates the creation of a plugin for the PluginManager app'

    def add_arguments(self, parser):
        parser.add_argument('plugin_name', type=str, help='The name of the plugin')
        parser.add_argument('--author', type=str, help='Author of the plugin')
        parser.add_argument('--pversion', type=str, default="1.0.0v", help='Version number of the plugin')
        parser.add_argument('--description', type=str, help='Description of the plugin')
        parser.add_argument('--type', choices=[message[0] for message in TYPES], help=' '.join([
            "Choose the type of plugin:",
            "(" + ', '.join([f"{message[1]}" for i, message in enumerate(TYPES)]) + ")",
        ]))

    def handle(self, *args, **options):
        plugin_name = options['plugin_name']
        author = options.get('author')
        version = options.get('pversion')
        description = options.get('description')
        plugin_type = options.get('type')
        plugin_dir = os.path.abspath(os.path.join(PLUGINS_DIR, plugin_name))
        if os.path.exists(plugin_dir):
            self.stdout.write(self.style.ERROR('There is a plugin with the same name. Choose a different name'))
            return

        os.makedirs(plugin_dir)
        if not plugin_type:
            plugin_type = int(input('\n'.join([
                "Choose the type of plugin:",
                '\n'.join([f"\t{i}. {message[1]}" for i, message in enumerate(TYPES)]),
                "Index: "
            ])) or 0)
        if not author:
            author = input('Enter the author of the plugin: ').strip()
        if not description:
            description = input('Enter the description of the plugin: ').strip()

        call_command('startapp', plugin_name, plugin_dir)
        init_file = os.path.join(plugin_dir, '__init__.py')

        context: PluginAppInfo = {
            'plugin_type': TYPES[int(plugin_type)][0] if isinstance(plugin_type, int) else plugin_type,
            'plugin_name': plugin_name,
            'author': author,
            'version': version,
            'description': description,
        }
        init_file_content = render_to_string('structures/init_template.pmt', context)

        templates_dir = os.path.join(plugin_dir, 'templates')
        os.makedirs(templates_dir)

        urls_file = os.path.join(plugin_dir, 'urls.py')
        urls_file_content = render_to_string('structures/urls_template.pmt')

        app_file = os.path.join(plugin_dir, 'apps.py')

        with (
            open(init_file, 'w') as init_file,
            open(urls_file, 'w') as urls_file,
            open(app_file, 'r') as rfile,
        ):
            init_file.write(init_file_content)
            urls_file.write(urls_file_content)
            content = rfile.read()
            new_content = re.sub(
                r"name = '(.*)'",
                f"name = 'PluginManager.plugins.{plugin_name}'",
                content
            )

        with open(app_file, 'w') as wfile:
            wfile.write(new_content)
        self.stdout.write(self.style.SUCCESS('Plugin created successfully!'))
