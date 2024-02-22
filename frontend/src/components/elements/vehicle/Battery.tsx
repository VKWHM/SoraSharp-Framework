import {IBattery} from "$/types/Serializers.ts";
import {memo, useContext, useEffect, useState} from "react";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {
    faBatteryEmpty,
    faBatteryFull,
    faBatteryHalf, faBatteryQuarter,
    faBatteryThreeQuarters,
} from "@fortawesome/free-solid-svg-icons";
import {Typography} from "@material-tailwind/react";
import {IconDefinition} from "@fortawesome/fontawesome-svg-core"
import {darkModeContext, socketContext} from "$/components/utils/Contexts.tsx";

const min_voltage = (voltage: number) => Math.floor(voltage / 3.27) * 3.27;
const max_voltage = (voltage: number) => Math.floor(voltage / 3.27) * 4.2;

export default memo(function Battery() {
    const {darkMode} = useContext(darkModeContext);
    const {socket} = useContext(socketContext)
    const [battery, setBattery] = useState<IBattery | undefined>(undefined);
    useEffect(() => {
        if (socket) {
            socket.addEventListener('message', (event) => {
                try {
                    const data = JSON.parse(event.data);
                    if (data.battery) {
                        setBattery(data.battery);
                    }
                } catch (e) {
                    console.error(e);
                }
            });
        } else {
            setBattery(undefined);
        }
    }, [socket]);
    let icon: IconDefinition;
    let percentage: number = battery?.voltage !== undefined ? (battery.voltage - min_voltage(battery.voltage)) / (max_voltage(battery.voltage) - min_voltage(battery.voltage)) * 100 : 0;
    if (percentage >= 80) {
        icon = faBatteryFull;
    } else if (percentage >= 60) {
        icon = faBatteryThreeQuarters;
    } else if (percentage >= 40) {
        icon = faBatteryHalf;
    } else if (percentage >= 20) {
        icon = faBatteryQuarter
    } else {
        icon = faBatteryEmpty;
    }
    return (
        <div className={`flex items-center `}>
            <FontAwesomeIcon icon={icon} rotation={270} size={'2xl'}
                             className={`dark:text-white col-span-1 row-span-4 text-blue-gray-900 ${!battery ? "opacity-30" : "opacity-90"} `}/>
            <div>
                <Typography placeholder={undefined} {...!darkMode && {color: "blue-gray"}}
                            className={`dark:text-gray-300 text-xs font-bold ${!battery && "opacity-30"}`}>
                    {!battery ? "-" : `${(percentage!).toFixed(2)}%`}
                </Typography>
                <Typography placeholder={undefined} {...!darkMode && {color: "blue-gray"}}
                            className={`dark:text-gray-300 text-xs font-bold ${!battery && "opacity-30"}`}>
                    {!battery ? "-" : `${battery.voltage}V`}
                </Typography>
            </div>
        </div>
    );
});