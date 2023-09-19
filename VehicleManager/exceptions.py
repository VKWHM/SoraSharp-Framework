from rest_framework import status
from rest_framework.exceptions import APIException


class ArmingError(Exception): pass


class MissionError(Exception): pass


class MissionPreparingError(Exception): pass


class VehicleConnectionError(APIException):
    status_code = status.HTTP_451_UNAVAILABLE_FOR_LEGAL_REASONS
    default_detail = "Could not connect to vehicle."
    default_code = "connection_error"
