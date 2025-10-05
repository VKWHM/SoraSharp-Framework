import {Hooks, Contexts} from "sorasharp";
// import Contexts from "./utils/Contexts";
import {useContext, useEffect, useState, memo} from "react";
import {
    Airspeed,
    Altimeter,
    AttitudeIndicator,
    HeadingIndicator,
} from 'react-typescript-flight-indicators'

const style = {
    w: 4, // width
    h: 1, // height
    isResizable: false,
};

export default memo(function Plugin() {
    const {addLayout, removeLayout} = useContext(Contexts.layoutContext);
    const {socket} = useContext(Contexts.socketContext);
    const [status, setStatus] = useState();
    useEffect(() => {
        addLayout("flight_indicators", style);
        return () => removeLayout("flight_indicators");
    }, []);
    useEffect(() => {
        if (socket) {
            socket.addEventListener("message", (event) => {
                const data = JSON.parse(event.data);
                if (data.type === "status") {
                    setStatus(data.payload);
                }
            });
            socket.addEventListener("close", (event) => {
                setStatus(undefined);
            });
        }
    }, [socket]);
    return (
        <div className={"relative w-full h-full max-h-full max-w-full flex items-center justify-center"}>
            <AttitudeIndicator
                roll={status?.attitude?.roll === undefined ? 0 : status.attitude.roll * 10}
                pitch={status?.attitude?.pitch === undefined ? 0 : status.attitude.pitch * 10}
                showBox={false}
            />
            <HeadingIndicator heading={status?.heading === undefined ? 0 : status.heading} showBox={false}/>
            <Airspeed speed={status?.airspeed !== undefined && status.airspeed >= 0 ? status.airspeed * 10 : 0} showBox={false} />
            <Altimeter altitude={status?.location?.alt !== undefined && status.location.alt >= 0 ? status.location.alt * 10 : 0} showBox={false} />
        </div>
    );
});
