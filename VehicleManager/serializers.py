from rest_framework import serializers

from .models import VehicleModel, VehicleTypes


class VehicleModelSerializer(serializers.ModelSerializer):
    type = serializers.PrimaryKeyRelatedField(queryset=VehicleTypes.objects.all())

    class Meta:
        model = VehicleModel
        fields = (
            'id', 'name', 'type', 'connection_endpoint', 'connection_baudrate', 'use_camera', 'use_servo', 'servo_pins',
            'camera_endpoint', 'last_takeoff')
        read_only_fields = ('id', 'last_takeoff')

    def update(self, instance, validated_data):
        instance.name = validated_data.get('name', instance.name)
        instance.type = validated_data.get('type', instance.type)
        instance.connection_endpoint = validated_data.get('connection_endpoint', instance.connection_endpoint)
        instance.connection_baudrate = validated_data.get('connection_baudrate', instance.connection_baudrate)
        instance.use_servo = validated_data.get('use_servo', instance.use_servo)
        instance.servo_pins = validated_data.get('servo_pins', instance.servo_pins)
        instance.use_camera = validated_data.get('use_camera', instance.use_camera)
        if instance.use_camera:
            instance.camera_endpoint = validated_data.get('camera_endpoint', instance.camera_endpoint)

        instance.save()
        return instance
