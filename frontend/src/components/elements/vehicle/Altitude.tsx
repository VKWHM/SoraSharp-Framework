import {ILocation} from "$/types/Serializers.ts";
import {memo, useContext} from "react";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {Typography} from "@material-tailwind/react";
import {faArrowsUpDown} from "@fortawesome/free-solid-svg-icons";
import {darkModeContext} from "$/components/utils/Contexts.tsx";

type Props = {
    alt: ILocation["alt"] | undefined,
}
export default memo(function Battery({alt}: Props) {
    const {darkMode} = useContext(darkModeContext);
    return (
        <div className={`flex items-center ${alt === undefined && "opacity-30"} gap-1`}>
            <FontAwesomeIcon icon={faArrowsUpDown} size={'2xl'}
                             className={`dark:text-white col-span-1 row-span-4 text-blue-gray-900`}/>
            <div>
                <Typography placeholder={undefined} {...!darkMode && {color: "blue-gray"}}
                            className={`dark:text-gray-300 text-xs font-bold`}>
                    {alt === undefined ? "-" : alt > 0 ? `${alt.toFixed(2)}M` : "0.0M"}
                </Typography>
            </div>
        </div>
    );
});