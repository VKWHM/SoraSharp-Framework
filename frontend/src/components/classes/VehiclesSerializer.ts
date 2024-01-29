import BaseSerializer from "$/components/classes/BaseSerializer";
import {IVehicleInfo} from "$/types/Serializers.ts";

export default class VehiclesSerializer extends BaseSerializer<IVehicleInfo> {
    map = {
        _is: ["use_camera", "use_servo"],
        _type: "type",
    }
}