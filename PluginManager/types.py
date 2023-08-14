from typing import Dict, NewType, Union

PluginInformationField = Union[
    "plugin_type",
    "plugin_name",
    "author",
    "version",
    "description"
]

PluginAppInfo = Dict[PluginInformationField, str | int]
