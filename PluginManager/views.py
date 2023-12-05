from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.exceptions import NotFound
from rest_framework.request import Request
from rest_framework.response import Response

from PluginManager.models import Plugin
from PluginManager.serializers import PluginSerializer
from SoraSharp.utils.decorators import superuser_required


@superuser_required
@api_view(['GET'])
def plugins_list_view(request: Request) -> Response:
    plugins = Plugin.objects.all()
    serializer = PluginSerializer(plugins, many=True)
    return Response(serializer.data)


@superuser_required
@api_view(['PUT'])
def plugins_update_view(request: Request, id: int) -> Response:
    try:
        plugin = Plugin.objects.get(id=id)
        serializer = PluginSerializer(instance=plugin, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    except Plugin.DoesNotExist:
        raise NotFound("Plugin not found.")

# TODO: Add plugin delete view
# TODO: Add plugin upload view