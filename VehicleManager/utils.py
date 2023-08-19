import math
import warnings

from dronekit import LocationGlobalRelative
import re

with warnings.catch_warnings():
    warnings.filterwarnings("ignore", category=FutureWarning)
    from coordinates.converter import convert_degrees_to_decimal


## 32°21'21"
class GPSLocation(LocationGlobalRelative):
    def __init__(self, *args):
        lat = args[0]
        lon = args[1]
        pattern = re.compile(r"(([0-9.-]+)°)?(([0-9.-]+)')?(([0-9.-]+)[('')|\"])?")
        lat_result = pattern.search(lat)
        lon_result = pattern.search(lon)
        if lat_result.group(0) != '' and lon_result.group(0) != '':
            lat_deg = float(lat_result.group(
                2) if lat_result.group(2) is not None else 0)
            lat_min = float(lat_result.group(
                4) if lat_result.group(4) is not None else 0)
            lat_sec = float(lat_result.group(
                6) if lat_result.group(6) is not None else 0)
            lon_deg = float(lon_result.group(
                2) if lon_result.group(2) is not None else 0)
            lon_min = float(lon_result.group(
                4) if lon_result.group(4) is not None else 0)
            lon_sec = float(lon_result.group(
                6) if lon_result.group(6) is not None else 0)
            lat_dd = convert_degrees_to_decimal(lat_deg, lat_min, lat_sec)
            lon_dd = convert_degrees_to_decimal(lon_deg, lon_min, lon_sec)
        else:
            (lat_dd, lon_dd) = float(lat), float(lon)
        super().__init__(lat_dd, lon_dd, float(args[2]))

    def export(self):
        return [self.lat, self.lon, self.alt]


def get_distance_metres(location1: LocationGlobalRelative, location2: LocationGlobalRelative) -> float:
    dlat = location2.lat - location1.lat
    dlong = location2.lon - location1.lon
    return math.sqrt((dlat * dlat) + (dlong * dlong)) * 1.113195e5
