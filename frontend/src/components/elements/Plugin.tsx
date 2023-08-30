import {IPlugin, PTypes} from "../../types/Serializers";
import React, {useContext, useRef, useState} from "react";
import axios from "axios";
import {Authentication} from "../../authentication";
import {Button, IconButton} from "@material-tailwind/react";
import {darkModeContext} from "../DarkModeToggle";
import {faPause, faEllipsis, faPlay} from "@fortawesome/free-solid-svg-icons";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";

type Props = {
    plugin: IPlugin,
}

export default function PluginRow({plugin}: Props) {
    const {darkMode} = useContext(darkModeContext);
    const [status, setStatus] = useState<boolean>(plugin.is_enable);
    const [loading, setLoading] = useState<boolean>(false);
    const divRef = useRef<HTMLDivElement>(null);
    const svgRef = useRef<SVGSVGElement>(null);
    const more = (event: React.MouseEvent<HTMLButtonElement>) => {
        const target = event.target as HTMLButtonElement;
        svgRef.current?.classList.toggle('rotate-90');
        divRef.current?.classList.toggle("h-[100px]" );
    }
    const changePluginStatus = async (event: React.MouseEvent<HTMLButtonElement>) => {
        const target = event.target as HTMLButtonElement;
        setLoading(true);
        await Authentication.getCsrf();
        await axios.put(`${window.location.protocol}//${window.location.hostname}:8000/api/plugins/${plugin.id}`, {is_enable: !status})
            .then(resposne => setStatus(resposne.data.is_enable))
            .catch(error => console.log(error.message))
        setLoading(false);
    }
    let plugin_icon;
    switch (plugin.type) {
        case PTypes.DRONE_MISSION_CONTROLLER:
            plugin_icon = "Mission";
            break;
        case PTypes.DRONE_PLUGIN:
            plugin_icon = "Drone Plugin";
            break
        case PTypes.AI_ALGORITHM:
            plugin_icon = "AI_ALGORITM"
            break;
    }
    return (
        <div className={`py-1 mx-1`}>
            <div ref={divRef} className={`shadow lister bg-neutral-200 dark:bg-neutral-700 rounded-xl h-[52px] overflow-hidden px-3`}>
                <ul className={`flex justify-between items-center w-full py-3`}>
                    <li className={``}>{plugin.information.name}</li>
                    <li >{plugin_icon}</li>
                    <li >{status ? (
                        <span className={`border dark:border-blue-900 border-green-400 bg-emerald-200 dark:bg-blue-700 dark:text-blue-200 text-emerald-800 px-2 py-[3px] rounded-2xl`}>Enabled</span>
                    ) : (
                        <span  className={`border border-rose-400 bg-rose-200 text-rose-800 dark:border-violet-800 dark:bg-violet-600 dark:text-violet-200 px-2 py-[3px] rounded-2xl`}>Disabled</span>
                    )}</li>
                    <li >
                        <IconButton onClick={more} ripple={false} className={`shadow`} size={"sm"} {...darkMode ? {variant: "gradient"} : {variant: "text"}}>
                            <FontAwesomeIcon ref={svgRef} className={`transition text-gray-800 dark:text-gray-400`} icon={faEllipsis} />
                        </IconButton>
                        <IconButton onClick={changePluginStatus} className={`shadow`} size={"sm"} {...darkMode ? {variant: "gradient"} : {variant: "text"}}>
                            {loading ? (
                                <svg className="animate-spin w-[14px] text-gray-800 dark:text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                            ) : status ? (
                                    // <svg className="text-gray-800 dark:text-gray-400" xmlns="http://www.w3.org/2000/svg" height="1em" viewBox="0 0 512 512" fill="none">
                                    //     <path fill="currentColor" d="M464 256A208 208 0 1 0 48 256a208 208 0 1 0 416 0zM0 256a256 256 0 1 1 512 0A256 256 0 1 1 0 256zm224-72V328c0 13.3-10.7 24-24 24s-24-10.7-24-24V184c0-13.3 10.7-24 24-24s24 10.7 24 24zm112 0V328c0 13.3-10.7 24-24 24s-24-10.7-24-24V184c0-13.3 10.7-24 24-24s24 10.7 24 24z"/>
                                    // </svg>
                                    <FontAwesomeIcon className="text-gray-800 dark:text-gray-400" icon={faPause} />
                                ) : (
                                    // <svg className="text-gray-800 dark:text-gray-400" xmlns="http://www.w3.org/2000/svg" height="1em" viewBox="0 0 512 512" fill="none">
                                    //     <path fill="currentColor" d="M464 256A208 208 0 1 0 48 256a208 208 0 1 0 416 0zM0 256a256 256 0 1 1 512 0A256 256 0 1 1 0 256zM188.3 147.1c7.6-4.2 16.8-4.1 24.3 .5l144 88c7.1 4.4 11.5 12.1 11.5 20.5s-4.4 16.1-11.5 20.5l-144 88c-7.4 4.5-16.7 4.7-24.3 .5s-12.3-12.2-12.3-20.9V168c0-8.7 4.7-16.7 12.3-20.9z"/>
                                    // </svg>
                                    <FontAwesomeIcon className="text-gray-800 dark:text-gray-400" icon={faPlay} />
                                )
                            }
                        </IconButton>
                    </li>
                </ul>
                <div className={`mt-1 mx-4`}>
                    <hr/>
                </div>
                <div className={`flex py-2 px-4 gap-3 justify-start items-center`}>
                    <span>{plugin.information.version}</span>

                    {plugin.information.description}
                </div>
            </div>
        </div>
    );
}