import {IGPS} from "$/types/Serializers.ts";
import {memo, useContext} from "react";
import {Typography} from "@material-tailwind/react";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faSatellite} from "@fortawesome/free-solid-svg-icons";
import {darkModeContext} from "$/components/utils/Contexts.tsx";

type Prpos = {
    gps: IGPS | undefined,
}

export default memo(function GPS({gps}: Prpos) {
    const {darkMode} = useContext(darkModeContext);
    return (
        <div className={`flex items-center gap-2 ${!gps && "opacity-30"}`}>
            <FontAwesomeIcon icon={faSatellite} size={'2xl'}
                             className={'dark:text-white col-span-1 row-span-4 text-blue-gray-900'}/>
            <div>
                <Typography placeholder={undefined} {...!darkMode && {color: "blue-gray"}}
                            className="dark:text-gray-300 text-xs font-bold">
                    {!gps ? "-" : gps.satellites_visible}
                </Typography>
                <Typography placeholder={undefined} {...!darkMode && {color: "blue-gray"}}
                            className="dark:text-gray-300 text-xs font-bold">
                    {!gps ? "-" : gps.fix_type}
                </Typography>
            </div>
        </div>
    );
});