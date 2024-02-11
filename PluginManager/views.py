from typing import Never

from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.exceptions import NotFound
from rest_framework.request import Request
from rest_framework.response import Response

from PluginManager.models import Plugin
from PluginManager.serializers import PluginSerializer
from SoraSharp.utils.decorators import superuser_required


@superuser_required
@api_view(['GET', 'POST'])
def plugins_list_view(request: Request) -> Response:
    match request.method:
        case "GET":
            plugins = Plugin.objects.all()
            serializer = PluginSerializer(plugins, many=True)
            return Response(serializer.data)
        case "POST":
            serializer = PluginSerializer(data=request.data, partial=True)
            serializer.is_valid(raise_exception=True)
            serializer.save()
            return Response(data=serializer.data, status=status.HTTP_201_CREATED)

@superuser_required
@api_view(['PUT', 'DELETE'])
def plugins_update_delete_view(request: Request, id: int) -> Response | Never:
    try:
        plugin = Plugin.objects.get(id=id)
        match request.method:
            case "PUT":
                serializer = PluginSerializer(instance=plugin, data=request.data, partial=True)
                if serializer.is_valid():
                    serializer.save()
                    return Response(serializer.data)
                return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            case "DELETE":
                try:
                    plugin.delete(force=False), plugin.information.delete()
                except RuntimeError as e:
                    return Response(data={"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
                except FileNotFoundError as e:
                    return Response(data={"detail": str(e)}, status=status.HTTP_404_NOT_FOUND)
                else:
                    return Response(status=status.HTTP_204_NO_CONTENT)
    except Plugin.DoesNotExist:
        raise NotFound("Plugin not found.")

