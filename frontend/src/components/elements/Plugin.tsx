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
        divRef.current?.classList.toggle("h-[100px]");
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
        <div className={`py-1 mx-1`} >
            <div ref={divRef}
                 className={`shadow lister bg-neutral-200 dark:bg-neutral-700 rounded-xl h-[52px] overflow-hidden px-3`} >
                <ul className={`flex justify-between items-center w-full py-3`} >
                    <li className={``} >{plugin.information.name}</li >
                    <li >{plugin_icon}</li >
                    <li >{status ? (
                        <span
                            className={`border dark:border-blue-900 border-green-400 bg-emerald-200 dark:bg-blue-700 dark:text-blue-200 text-emerald-800 px-2 py-[3px] rounded-2xl`} >Enabled</span >
                    ) : (
                        <span
                            className={`border border-rose-400 bg-rose-200 text-rose-800 dark:border-violet-800 dark:bg-violet-600 dark:text-violet-200 px-2 py-[3px] rounded-2xl`} >Disabled</span >
                    )}</li >
                    <li >
                        <IconButton onClick={more} ripple={false} className={`shadow`}
                                    size={"sm"} {...darkMode ? {variant: "gradient"} : {variant: "text"}}>
                            <FontAwesomeIcon ref={svgRef} className={`transition text-gray-800 dark:text-gray-400`}
                                             icon={faEllipsis} />
                        </IconButton >
                    </li >
                </ul >
                <div className={`mt-1 mx-4`} >
                    <hr />
                </div >
                <div className={`flex py-2 px-4 gap-3 justify-start items-center`} >
                    <span >{plugin.information.version}</span >

                    {plugin.information.description}
                </div >
            </div >
        </div >
    );
}