import os
import shutil

from django.core.management import call_command


class PluginNotCreatedError(Exception): pass


class PluginTestManager:

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        with open(os.devnull, 'w') as null_device:
            call_command(
                "create_plugin", cls.plugin_name,
                "--author", cls.plugin_author,
                "--pversion", cls.plugin_version,
                "--description", cls.plugin_description,
                "--vehicle", cls.plugin_vehicle,
                "--type", cls.plugin_type,
                stdout=null_device
            )
        if not os.path.exists(cls.plugin_path):
            raise PluginNotCreatedError(f"The {cls.plugin_name} Plugin File not Exist.")

    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()

        if os.path.exists(cls.plugin_path):
            shutil.rmtree(cls.plugin_path)
