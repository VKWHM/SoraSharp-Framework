import BaseSerializer from "./BaseSerializer";
import {IVehicleInfo} from "../../types/Serializers";

export default class VehiclesSerializer extends BaseSerializer<IVehicleInfo> {
    map = {
        _is: ["use_camera", "use_servo"],
        _type: "type",
    }
}