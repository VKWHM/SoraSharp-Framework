from django.apps import AppConfig

# from django.apps import apps
# from .utils.static_files_installer import append_to_statics


class SorasharpConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'SoraSharp'

    # Deprecated
    # def ready(self):
    #     for app in apps.app_configs.values():
    #         if 'django' not in app.name:
    #             append_to_statics(app)
