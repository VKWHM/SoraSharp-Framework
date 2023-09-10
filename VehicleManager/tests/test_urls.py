from django.test import TestCase
from django.urls import resolve, reverse

from VehicleManager.views import (VehicleGetUpdateDeleteView,
                                  VehicleListCreateView)


class VehicleURLTest(TestCase):
    def test_list_create_vehicle_url_resolves(self):
        url = reverse('vehicles:list-create-vehicle')
        self.assertEqual(resolve(url).func.view_class, VehicleListCreateView)

    def test_get_update_delete_vehicle_url_resolves(self):
        url = reverse('vehicles:get-update-delete-vehicle', kwargs={'id': 1})  # Assuming vehicle ID is 1
        self.assertEqual(resolve(url).func.view_class, VehicleGetUpdateDeleteView)
