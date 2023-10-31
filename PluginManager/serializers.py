from rest_framework import serializers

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
        fields = ('id', 'app_name', 'information', 'is_enable', 'type', 'vehicle')
        read_only_fields = ('id', 'app_name', 'information', 'type', 'vehicle')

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
