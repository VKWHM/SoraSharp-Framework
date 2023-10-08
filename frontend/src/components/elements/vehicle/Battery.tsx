import {IBattery} from "../../../types/Serializers";
import React, {memo, useContext} from "react";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {
    faBatteryEmpty,
    faBatteryFull,
    faBatteryHalf, faBatteryQuarter,
    faBatteryThreeQuarters,
} from "@fortawesome/free-solid-svg-icons";
import {Typography} from "@material-tailwind/react";
import {IconDefinition} from "@fortawesome/free-regular-svg-icons";
import {darkModeContext} from "../../utils/Contexts";

type Props = {
    battery: IBattery | undefined,
}
export default memo(function Battery({battery}: Props) {
    const {darkMode} = useContext(darkModeContext);
    let icon: IconDefinition;
    let percentage: number;
    if (battery?.capacity) {
        const voltage = battery.voltage
        const capacity = battery.capacity
        percentage = (voltage / capacity) * 100;
        if (percentage >= .75) {
            icon = faBatteryFull;
        } else if (percentage >= .50) {
            icon = faBatteryThreeQuarters;
        } else if (percentage >= .25) {
            icon = faBatteryHalf;
        } else {
            icon = faBatteryQuarter;
        }
    } else {
        icon = faBatteryEmpty
    }
    return (
        <div className={`flex items-center `}>
            <FontAwesomeIcon icon={icon} rotation={270} size={'2xl'} className={`dark:text-white col-span-1 row-span-4 text-blue-gray-900 ${!battery?.capacity ? "opacity-30" : "opacity-90"} `}/>
            <div>
                <Typography {...!darkMode && {color: "blue-gray"}}
                            className={`dark:text-gray-300 text-xs font-bold ${!battery?.capacity && "opacity-30"}`}>
                    {!battery?.capacity ? "-" : `${(percentage! * 100).toFixed(2)}%`}
                </Typography>
                <Typography {...!darkMode && {color: "blue-gray"}}
                            className={`dark:text-gray-300 text-xs font-bold ${!battery && "opacity-30"}`}>
                    {!battery ? "-" : `${battery.voltage}V`}
                </Typography>
            </div>
        </div>
    );
});