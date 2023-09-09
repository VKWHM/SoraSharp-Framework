import debounce from 'lodash.debounce';
import {useParams} from "react-router-dom";
import {useVehicle, useWebsocket} from "../components/Hooks";
import {IVehicleStatus} from "../types/Serializers";
import {useEffect, useReducer} from "react";

type Action = {
    type: "data",
    payload: any,
}


function reducer(state: IVehicleStatus, action: Action): IVehicleStatus {
    switch (action.type) {
        case "data":
            return Object.assign({}, state, action.payload)
        default:
            return state
    }
}

const initialStatus: IVehicleStatus = {}
export default function Controll() {
    const {id} = useParams();
    const [socket, reconnect] = useWebsocket(`/ws/vehicles/${id}/status`);
    const [vehicle] = useVehicle(Number(id));
    const [status, dispatch] = useReducer(reducer, initialStatus);
    console.log('ok')
    useEffect(() => {
        if (socket !== null) {
            socket.addEventListener("message", (event) => {
                // debouncedUpdateDOM(JSON.parse(event.data))
                dispatch({type: "data", payload: JSON.parse(event.data)});
            })
        }
    }, [socket]);
    return (
        <div>
            <h1>Vehicle Controller Page</h1>
            <h2>{vehicle?.name}</h2>
            <div>
                <ul>
                    <li>Motors: {status.armed ? "Arm" : "Disarm"}</li>
                    <li>Mode: {status.mode}</li>
                    <li>Location Alt: {status.location?.alt}</li>
                    <li>Location Lat: {status.location?.lat}</li>
                    <li>Location Lon: {status.location?.lon}</li>
                    <li>Airspeed: {status.airspeed}</li>
                    <li>Heading: {status.heading}</li>
                    <li>GPS: {`${status.gps_0?.epv}, ${status.gps_0?.eph}, ${status.gps_0?.fix_type}, ${status.gps_0?.satellites_visible}`}</li>
                    <li>Battery Voltage: {status.battery?.voltage}</li>
                    <li>Battery Current: {status.battery?.current}</li>
                    <li>Attitude pitch: {status.attitude?.pitch}</li>
                    <li>Attitude yaw: {status.attitude?.yaw}</li>
                    <li>Attitude roll: {status.attitude?.roll}</li>
                </ul>
            </div>
            <button onClick={reconnect}>Reconnect</button>

        </div>

    )
}