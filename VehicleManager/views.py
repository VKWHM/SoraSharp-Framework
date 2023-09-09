from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view
from rest_framework.exceptions import NotFound
from rest_framework.response import Response
from rest_framework.reverse import reverse
from rest_framework.views import APIView
from rest_framework.request import Request

from SoraSharp.utils.decorators import SuperuserRequiredMixin, superuser_required
from VehicleManager.models import VehicleModel
from VehicleManager.serializers import VehicleModelSerializer


@superuser_required
@api_view(['POST'])
def connect_to_vehicle(request: Request, id: int) -> Response:
    try:
        vehicle = VehicleModel.objects.get(id=id)
        controller = vehicle.get_controller()
        if not controller.connected:
            controller.connect()
        token, created = Token.objects.get_or_create(user=request.user)
        return Response({'token': token.key})
    except VehicleModel.DoesNotExist:
        raise NotFound("Vehicle not found.")


class VehicleListCreateView(SuperuserRequiredMixin, APIView):
    @staticmethod
    def get(request: Request) -> Response:
        vehicles = VehicleModel.objects.all()
        serializer = VehicleModelSerializer(vehicles, many=True)
        return Response(serializer.data)

    @staticmethod
    def post(request: Request) -> Response:
        serializer = VehicleModelSerializer(data=request.data)
        if serializer.is_valid():
            vehicle = serializer.save()
            headers = {
                "Location": reverse("main:get-update-delete-user", kwargs={"id": vehicle.id}, request=request)
            }
            return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class VehicleGetUpdateDeleteView(SuperuserRequiredMixin, APIView):

    @staticmethod
    def get_vehicle(id_: int) -> VehicleModel:
        try:
            return VehicleModel.objects.get(id=id_)
        except VehicleModel.DoesNotExist:
            raise NotFound("User not found.")

    def get(self, request: Request, id: int) -> Response:
        vehicles = self.get_vehicle(id)
        return Response(VehicleModelSerializer(vehicles).data)

    def put(self, request: Request, id: int) -> Response:
        vehicles = self.get_vehicle(id)
        serializer = VehicleModelSerializer(vehicles, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request: Request, id: int) -> Response:
        vehicles = self.get_vehicle(id)
        vehicles.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
