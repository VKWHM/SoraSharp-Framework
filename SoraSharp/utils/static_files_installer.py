# Deprecated
# import os
#
# from django.apps import AppConfig, apps
# from django.conf import settings
#
#
# def append_to_statics(app: AppConfig | str) -> None:
#     if not isinstance(app, AppConfig):
#         app = apps.get_app_config(app)
#
#     path = os.path.join(app.path, 'static')
#     if os.path.exists(path):
#         settings.STATICFILES_DIRS.append((app.label, path))
#
#
# def remove_from_statics(app: AppConfig | str) -> None:
#     if not isinstance(app, AppConfig):
#         app = apps.get_app_config(app)
#
#     for _dir in settings.STATICFILES_DIRS:
#         if isinstance(_dir, tuple) and _dir[0] == app.label:
#             settings.STATICFILES_DIRS.remove(_dir)
