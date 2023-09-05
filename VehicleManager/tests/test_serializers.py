from django.test import TestCase
from VehicleManager.models import VehicleTypes, VehicleModel
from VehicleManager.serializers import  VehicleModelSerializer


class VehicleModelSerializerTest(TestCase):
    def test_valid_vehicle_model_serializer(self):
        # Create a sample VehicleTypes instance
        vehicle_type = VehicleTypes.objects.create(name='Type 1')

        # Create a sample VehicleModel instance
        vehicle_model = VehicleModel.objects.create(
            name='Model 1',
            type=vehicle_type,
            connection_endpoint='Endpoint 1',
            connection_baudrate=9600,
            use_camera=True,
            use_servo=True,
            servo_pins=[1, 2, 3],
            camera_endpoint='Camera Endpoint 1'
        )

        # Serialize the instance
        serializer = VehicleModelSerializer(vehicle_model)

        # Check that the serialized data matches the expected data
        expected_data = {
            'id': vehicle_model.id,
            'name': 'Model 1',
            'type': vehicle_type.id,
            'connection_endpoint': 'Endpoint 1',
            'connection_baudrate': 9600,
            'use_camera': True,
            'use_servo': True,
            'servo_pins': [1, 2, 3],
            'camera_endpoint': 'Camera Endpoint 1',
            'last_takeoff': None  # Replace with a valid date if needed
        }
        self.assertEqual(serializer.data, expected_data)
