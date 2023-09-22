import {IBattery, ILocation} from "../../../types/Serializers";
import React, {memo, useContext} from "react";
import {darkModeContext} from "../DarkModeToggle";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {Typography} from "@material-tailwind/react";
import {faArrowsUpDown} from "@fortawesome/free-solid-svg-icons";

type Props = {
    alt: ILocation["alt"] | undefined,
}
export default memo(function Battery({alt}: Props) {
    const {darkMode} = useContext(darkModeContext);
    return (
        <div className={`flex items-center ${!alt && "opacity-30"} gap-1`}>
            <FontAwesomeIcon icon={faArrowsUpDown} size={'2xl'} className={`dark:text-white col-span-1 row-span-4 text-blue-gray-900`}/>
            <div>
                <Typography {...!darkMode && {color: "blue-gray"}}
                            className={`dark:text-gray-300 text-xs font-bold`}>
                    {!alt ? "-" : alt > 0 ? `${alt.toFixed(2)}M` : "0.0M"}
                </Typography>
            </div>
        </div>
    );
});