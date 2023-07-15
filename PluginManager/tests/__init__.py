import os
import shutil

from django.core.management import call_command


class PluginNotCreatedError(Exception): pass


class PluginTestManager:

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        call_command(
            "create_plugin", cls.plugin_name,
            "--author", cls.plugin_author,
            "--pversion", cls.plugin_version,
            "--description", cls.plugin_description,
            "--type", cls.plugin_type
        )
        if not os.path.exists(cls.plugin_path):
            raise PluginNotCreatedError(f"The {cls.plugin_name} Plugin File not Exist.")

    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()

        if os.path.exists(cls.plugin_path):
            shutil.rmtree(cls.plugin_path)
