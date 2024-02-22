import logging

from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.exceptions import NotFound
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.reverse import reverse
from rest_framework.views import APIView

from PluginManager.models import Plugin
from SoraSharp.utils.decorators import SuperuserRequiredMixin
from VehicleManager.exceptions import (ArmingError, MissionError,
                                       MissionPreparingError)
from VehicleManager.models import VehicleModel
from VehicleManager.serializers import VehicleModelSerializer

logger = logging.getLogger("VehicleManager.views")


@api_view(['POST'])
def vehicle_controlling(request: Request, id: int) -> Response:
    try:
        vehicle = VehicleModel.objects.get(id=id)
    except VehicleModel.DoesNotExist:
        raise NotFound("Vehicle not found.")
    controller = vehicle.get_controller()
    if not controller.connected:
        msg = "The vehicle is not connected."
        logger.warning(f"({request.user.username}) {msg}")
        return Response({"detail": msg}, status=status.HTTP_451_UNAVAILABLE_FOR_LEGAL_REASONS)
    match request.data:
        case {"command": "cancel"}:
            if controller.on_mission:
                controller.cancel_mission()
                return Response(status=status.HTTP_202_ACCEPTED)
            else:
                return Response({"detail": "No mission to do cancel"},
                                status=status.HTTP_451_UNAVAILABLE_FOR_LEGAL_REASONS)

    if controller.on_mission:
        msg = f"The vehicle {vehicle.name} has already started mission. You can't send command to it."
        logger.warning(f"({request.user.username}) {msg}")
        return Response({"detail": msg}, status=status.HTTP_451_UNAVAILABLE_FOR_LEGAL_REASONS)
    try:
        match request.data:
            case {"command": "is_armable"}:
                controller.pre_arm()
                return Response(status=status.HTTP_202_ACCEPTED)
            case {"command": "arm"}:
                controller.arm()
                return Response(status=status.HTTP_202_ACCEPTED)
            case {"command": "change_mode", "mode": mode} if mode in controller.available_modes:
                controller.logger.info(f"Change mode to {mode}")
                controller.vehicle.mode = mode
                return Response(status=status.HTTP_202_ACCEPTED)
            case {"command": "set_mission", "id": mission_id, **dict_} if getattr(controller, "mission_acceptability",
                                                                                  False) and isinstance(mission_id,
                                                                                                        int):
                if dict_.get("data") is not None:
                    if controller.set_mission_fields(dict_["data"], mission_id):
                        return Response(status=status.HTTP_202_ACCEPTED)
                s = controller.set_mission_plugin(mission_id)
                if s is not None:
                    return Response(s, status=status.HTTP_200_OK)
                return Response(status=status.HTTP_202_ACCEPTED)
            case {"command": "start_mission"} if getattr(controller, "mission_acceptability", False):
                controller.start_mission()
                return Response(status=status.HTTP_202_ACCEPTED)
            case _:
                return Response({"detail": "Invalid Command."}, status=status.HTTP_400_BAD_REQUEST)
    except (MissionPreparingError, ArmingError) as e:
        controller.logger.warning(str(e))
        return Response({"detail": str(e)}, status=status.HTTP_451_UNAVAILABLE_FOR_LEGAL_REASONS)
    except (MissionError, AssertionError) as e:
        controller.logger.error(str(e))
        return Response({"detail": str(e)}, status=status.HTTP_451_UNAVAILABLE_FOR_LEGAL_REASONS)

    except Exception as e:
        controller.logger.critical(str(e))
        return Response({"detail": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    except Plugin.DoesNotExist:
        raise NotFound("Plugin mission not enabled or not incompatible.")


class VehicleConnectionCreateDeleteView(SuperuserRequiredMixin, APIView):
    @staticmethod
    def get_vehicle(id_: int) -> VehicleModel:
        try:
            return VehicleModel.objects.get(id=id_)
        except VehicleModel.DoesNotExist:
            raise NotFound("Vehicle not found.")

    def post(self, request: Request, id: int) -> Response:
        vehicle = self.get_vehicle(id)
        controller = vehicle.get_controller()
        if not controller.connected:
            controller.connect()
        return Response(status=status.HTTP_204_NO_CONTENT)

    def delete(self, request: Request, id: int) -> Response:
        vehicle = self.get_vehicle(id)
        controller = vehicle.get_controller()
        if controller.connected:
            controller.disconnect()
            controller.initialized = False
        return Response(status=status.HTTP_204_NO_CONTENT)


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
            raise NotFound("Vehicle not found.")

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
        controller = vehicles.get_controller()
        if controller.connected:
            return Response({"detail": "The vehicle is connected. Please disconnect it first."},
                            status=status.HTTP_400_BAD_REQUEST)
        vehicles.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
