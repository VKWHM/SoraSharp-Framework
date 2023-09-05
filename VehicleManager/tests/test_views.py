from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from SoraSharp.models import User
from VehicleManager.models import VehicleModel, VehicleTypes


class VehicleListCreateViewTest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.url = reverse('vehicles:list-create-vehicle')
        self.superuser_credentials = {
            'username': 'superuser',
            'password': 'superuserpassword'
        }
        self.superuser = User.objects.create_superuser(**self.superuser_credentials)
        self.superuser.save()
        self.vehicle_type = VehicleTypes.objects.create(name="Type 1", controller="YourController")
        self.vehicle_model = VehicleModel.objects.create(
            name="Model 1",
            type=self.vehicle_type,
            connection_endpoint="endpoint",
            connection_baudrate=9600,
            use_camera=True,
            use_servo=True,
            servo_pins=[1, 2, 3],
            camera_endpoint="camera_endpoint",
            last_takeoff=None  # Replace with a valid date if needed
        )
        self.vehicle_type.save()
        self.vehicle_model.save()

    def test_list_vehicles(self):
        self.client.login(**self.superuser_credentials)
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)  # Assuming there is one superuser

    def test_create_vehicle(self):
        data = {
            'name': 'NewVehicle',
            'type': 1,
            'connection_endpoint': 'NewEndpoint',
            'connection_baudrate': 115200
        }
        self.client.login(**self.superuser_credentials)
        response = self.client.post(self.url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(VehicleModel.objects.count(), 2)  # One existing superuser and one newly created vehicle
        self.assertEqual(VehicleModel.objects.latest('id').name, 'NewVehicle')


class VehicleGetUpdateDeleteViewTest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.superuser_credentials = {
            'username': 'superuser',
            'password': 'superuserpassword'
        }
        self.superuser = User.objects.create_superuser(**self.superuser_credentials)
        self.superuser.save()
        self.vehicle_type = VehicleTypes.objects.create(name="Type 1", controller="YourController")
        self.vehicle_model = VehicleModel.objects.create(
            name="Model 1",
            type=self.vehicle_type,
            connection_endpoint="endpoint",
            connection_baudrate=9600,
            use_servo=True,
            servo_pins=[1, 2, 3],
            camera_endpoint="camera_endpoint",
            last_takeoff=None  # Replace with a valid date if needed
        )
        self.vehicle_type.save()
        self.vehicle_model.save()

    def test_get_vehicle(self):
        url = reverse('vehicles:get-update-delete-vehicle', kwargs={'id': self.vehicle_model.id})
        self.client.login(**self.superuser_credentials)
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['name'], self.vehicle_model.name)

    def test_update_vehicle(self):
        url = reverse('vehicles:get-update-delete-vehicle', kwargs={'id': self.vehicle_model.id})
        data = {
            'name': 'UpdatedVehicle',
            'connection_endpoint': 'UpdatedEndpoint',
            'connection_baudrate': 115200,
            'use_camera': True,
            'use_servo': True,
            'servo_pins': [1, 2, 3],
            'camera_endpoint': 'UpdatedCameraEndpoint',
            'type': 1,
        }
        self.client.login(**self.superuser_credentials)
        response = self.client.put(url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.vehicle_model.refresh_from_db()
        self.assertEqual(self.vehicle_model.name, 'UpdatedVehicle')

    def test_delete_vehicle(self):
        url = reverse('vehicles:get-update-delete-vehicle', kwargs={'id': self.vehicle_model.id})
        self.client.login(**self.superuser_credentials)
        response = self.client.delete(url)
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        with self.assertRaises(VehicleModel.DoesNotExist):
            self.vehicle_model.refresh_from_db()
