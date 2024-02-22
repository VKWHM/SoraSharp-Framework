import {ILocation} from "$/types/Serializers.ts";
import {memo, useContext, useEffect, useState} from "react";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {Typography} from "@material-tailwind/react";
import {faArrowsUpDown} from "@fortawesome/free-solid-svg-icons";
import {darkModeContext, socketContext} from "$/components/utils/Contexts.tsx";

export default memo(function Altitude() {
    const {darkMode} = useContext(darkModeContext);
    const {socket} = useContext(socketContext)
    const [location, setLocation] = useState<ILocation | undefined>(undefined);
    useEffect(() => {
        if (socket) {
            socket.addEventListener('message', (event) => {
                try {
                    const data = JSON.parse(event.data);
                    if (data.location) {
                        setLocation(data.location);
                    }
                } catch (e) {
                    console.error(e);
                }
            });
        } else {
            setLocation(undefined);
        }
    }, [socket]);
    return (
        <div className={`flex items-center ${!location && "opacity-30"} gap-1`}>
            <FontAwesomeIcon icon={faArrowsUpDown} size={'2xl'}
                             className={`dark:text-white col-span-1 row-span-4 text-blue-gray-900`}/>
            <div>
                <Typography placeholder={undefined} {...!darkMode && {color: "blue-gray"}}
                            className={`dark:text-gray-300 text-xs font-bold`}>
                    {location === undefined ? "-" : location.alt > 0 ? `${location.alt.toFixed(2)}M` : "0.0M"}
                </Typography>
            </div>
        </div>
    );
});