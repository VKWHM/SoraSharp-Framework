import os.path
import tarfile

import yaml
from rest_framework import serializers

from PluginManager import PLUGINS_DIR
from PluginManager.models import Plugin, PluginInfo
from PluginManager.utils.app_installer import install_app, uninstall_app
from VehicleManager.models import VehicleTypes


class PluginInfoSerializer(serializers.ModelSerializer):
    class Meta:
        model = PluginInfo
        fields = ('name', 'author', 'version', 'description')
        read_only_fields = ('name', 'author', 'version', 'description')


class PluginSerializer(serializers.ModelSerializer):
    vehicle = serializers.PrimaryKeyRelatedField(queryset=VehicleTypes.objects.all())
    information = PluginInfoSerializer()

    class Meta:
        model = Plugin
        fields = ('id', 'app_name', 'information', 'is_enable', 'type', 'vehicle', 'file')
        extra_kwargs = {
            'file': {'write_only': True}
        }
        read_only_fields = ('id', 'app_name', 'information', 'type', 'vehicle')

    @staticmethod
    def validate_file(value):
        if not (value.name.endswith('.tgz') or value.name.endswith('.tar.gz')):
            raise serializers.ValidationError("Unsupported file extension. Only .tgz and .tar.gz are allowed.")
        return value

    def create(self, validated_data):
        with tarfile.open(fileobj=validated_data['file'].file, mode='r:gz') as tar:
            filename = './plugin_details.yaml'
            if filename not in tar.getnames():
                raise serializers.ValidationError({'file': "File doesn't contain plugin_details.yaml file."})

            file_info = tar.getmember(filename)
            file_content = tar.extractfile(file_info).read()
            plugin_detail = yaml.safe_load(file_content)
            plugin_python_path = os.path.join(PLUGINS_DIR, plugin_detail['app_name'])
            if os.path.exists(plugin_python_path) or Plugin.objects.filter(app_name=plugin_detail['app_name']).count() != 0:
                raise serializers.ValidationError({'file': f"Plugin with name '{plugin_detail['app_name']}' already exists."})
            plugin_info = PluginInfo(**plugin_detail['information'])
            plugin_vehicle = VehicleTypes.objects.get(name=plugin_detail['vehicle'])
            plugin = Plugin(
                information=plugin_info,
                type=plugin_detail['type'],
                vehicle=plugin_vehicle,
                python_path=plugin_python_path,
                app_name=plugin_detail['app_name'],
                file=validated_data['file']
            )
            os.mkdir(plugin_python_path)
            tar.extractall(path=plugin_python_path)
            plugin_info.save()
            plugin.save()
        return plugin

    def update(self, instance: Plugin, validated_data):
        is_enable: bool = validated_data.get("is_enable", None)
        if is_enable is not None and is_enable != instance.is_enable:
            instance.is_enable = is_enable
            if is_enable:
                valid, msg = instance.files_valid()
                if not valid:
                    raise serializers.ValidationError(msg)
                install_app(instance)
            else:
                uninstall_app(instance)
            instance.save()

        return instance
