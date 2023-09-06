import {useParams} from "react-router-dom";
import {useVehicle} from "../components/Hooks";
import {Navigate} from "react-router";

export default function Controll() {
    const {id} = useParams();
    const [vehicle] = useVehicle(Number(id));
    return (
        <div>
            <h1>Vehicle Controller Page</h1>
            <h2>{vehicle?.name}</h2>

        </div>

    )
}