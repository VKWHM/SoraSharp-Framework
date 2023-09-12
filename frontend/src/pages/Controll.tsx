import {useParams} from "react-router-dom";
import {usePlugins, useVehicle, useWebsocket} from "../components/Hooks";
import {IVehicleStatus, PTypes} from "../types/Serializers";
import {useEffect, useReducer} from "react";
import {Button, Select, Option} from "@material-tailwind/react";

type Action = {
    type: "status" | "modes" | "log",
    payload: any,
}

interface IVehicle {
    connected: boolean,
    status?: IVehicleStatus,
    modes?: string[],
}

function reducer(state: IVehicle, action: Action): IVehicle {
    switch (action.type) {
        case "status":
            return {...state, status: Object.assign({}, state.status, action.payload)}
        case "modes":
            return {...state, modes: action.payload}
        case "log":
            console.log(action.payload.msg)
        default:
            return state
    }
}

const initialStatus: IVehicle = {
    connected: false,
}
export default function Controll() {
    const {id} = useParams();
    const [socket, reconnect] = useWebsocket(`/ws/vehicles/${id}/status`);
    const [info] = useVehicle(Number(id));
    const [plugins] = usePlugins();
    const [vehicle, dispatch] = useReducer(reducer, initialStatus);
    useEffect(() => {
        if (socket !== null) {
            socket.addEventListener("message", (event) => {
                dispatch(JSON.parse(event.data));
            })
        }
    }, [socket]);
    return (
        <div>
            <h1>Vehicle Controller Page</h1>
            <h2>{info?.name}</h2>
            <div>
                <ul>
                    <li>Motors: {vehicle.status?.armed ? "Arm" : "Disarm"}</li>
                    <li>Mode: {vehicle.status?.mode}</li>
                    <li>Location Alt: {vehicle.status?.location?.alt}</li>
                    <li>Location Lat: {vehicle.status?.location?.lat}</li>
                    <li>Location Lon: {vehicle.status?.location?.lon}</li>
                    <li>Airspeed: {vehicle.status?.airspeed}</li>
                    <li>Heading: {vehicle.status?.heading}</li>
                    <li>GPS: {`${vehicle.status?.gps_0?.epv}, ${vehicle.status?.gps_0?.eph}, ${vehicle.status?.gps_0?.fix_type}, ${vehicle.status?.gps_0?.satellites_visible}`}</li>
                    <li>Battery Voltage: {vehicle.status?.battery?.voltage}</li>
                    <li>Battery Current: {vehicle.status?.battery?.current}</li>
                    <li>Attitude pitch: {vehicle.status?.attitude?.pitch}</li>
                    <li>Attitude yaw: {vehicle.status?.attitude?.yaw}</li>
                    <li>Attitude roll: {vehicle.status?.attitude?.roll}</li>
                </ul>
            </div>
            <Button onClick={reconnect}>Reconnect</Button>
            <Select disabled={socket === null} onChange={(value) => {
                if (value !== undefined) {
                    socket?.send(JSON.stringify({
                        type: "mode",
                        payload: value,
                    }))
                }
            }}>
                {vehicle.modes !== undefined ? vehicle.modes.map((value_, index) => (
                    <Option key={value_ + index} value={value_}>{value_}</Option>
                )) : (
                    <Option disabled={true}>Loading...</Option>
                )}
            </Select>
            <Select disabled={socket === null} onChange={(value) => {
                if (value !== undefined) {
                    socket?.send(JSON.stringify({
                        type: "mission",
                        payload: value,
                    }))
                }
            }}>
                {plugins !== undefined ? plugins.filter(plugin => plugin.type === PTypes.DRONE_MISSION_CONTROLLER && plugin.is_enable).map((plugin, index) => (
                    <Option key={plugin.information.name + index} value={plugin.id.toString()}>{plugin.information.name}</Option>
                )) : (
                    <Option disabled={true}>Loading...</Option>
                )}
            </Select>
        </div>

    )
}
