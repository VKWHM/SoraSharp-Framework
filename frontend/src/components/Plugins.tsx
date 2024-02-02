import {IPlugin, PTypes} from "$/types/Serializers.ts";
import DeletionConfirm from "$/components/elements/DeletionConfirm";
import React, {memo, useContext, useRef, useState} from "react";
import {alertContext, darkModeContext} from "$/components/utils/Contexts.tsx";
import {
    Button,
    Card,
    CardBody,
    CardHeader,
    Chip,
    IconButton,
    Tab,
    Tabs,
    TabsHeader,
    Tooltip,
    Typography
} from "@material-tailwind/react";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {
    faEllipsis,
    faListCheck,
    faMicrochip,
    faPause,
    faPlay,
    faPlugCirclePlus,
    faScrewdriverWrench,
    faTrashCan,
} from "@fortawesome/free-solid-svg-icons";
import {usePlugins, useRequest} from "./utils/Hooks";
import PluginsSerializer from "./classes/PluginsSerializer";

export default function Plugins() {
    const plugins = usePlugins();
    const [handle, setHandle] = useState<() => void>(() => {
    });
    const [open, setOpen] = useState<boolean>(false);
    const [statusTab, setStatusTab] = useState<string>("both");
    const [typeTab, setTypeTab] = useState<string>("all");
    const {darkMode} = useContext(darkModeContext);
    if (statusTab !== "both") {
        plugins.is(statusTab === "enabled")
    }
    if (typeTab !== "all") {
        plugins.type(typeTab as PTypes);
    }
    return (
       <Card placeholder={undefined}
             className={`dark:bg-d-secondary w-full row-span-4 ${!plugins.state && "opacity-60 cursor-progress"} shadow-[2px_2px_30px_#c9c9c9] dark:shadow-[2px_2px_30px_rgba(0,0,0,0.75)]`}>
            <DeletionConfirm
                state={{open, setOpen}}
                handleClick={handle}>
                Are you sure you want to delete this plugin?
            </DeletionConfirm>
            <CardHeader placeholder={undefined} floated={false} shadow={false} className={`dark:bg-d-secondary rounded-none overflow-visible`}>
                <div className={`mb-3 flex items-center justify-between gap-8`}>
                    <div>
                        <Typography placeholder={undefined} variant="h5" {...!darkMode && {color: "blue-gray"}}
                                    className={`dark:text-d-quinary`}>
                            Plugins list
                        </Typography>
                        <Typography placeholder={undefined} variant="small" {...!darkMode && {color: "gray"}}
                                    className="mt-1 font-normal dark:text-gray-400">
                            See information and status of plugins.
                        </Typography>
                    </div>
                    <div className={`flex gap-2 items-center flex-wrap justify-end`}>
                        <Tabs value="all" className="w-full md:w-max">
                            <TabsHeader placeholder={undefined}
                                className="bg-gray-300 dark:bg-blue-gray-900 p-0"
                                indicatorProps={{
                                    className:
                                        "dark:bg-d-quaternary bg-blue-gray-100",
                                }}
                            >
                                {[
                                    {label: "All", value: "all"},
                                    {label: "Mission", value: PTypes.MISSION_CONTROLLER},
                                    {label: "Helper", value: PTypes.CONTROL_HELPER}
                                ].map(({label, value}) => (
                                    <Tab placeholder={undefined} key={value} value={value} id={value} className={'dark:text-gray-200'}
                                         onClick={(event) => setTypeTab(event.currentTarget.id)}>
                                        &nbsp;&nbsp;{label}&nbsp;&nbsp;
                                    </Tab>
                                ))}
                            </TabsHeader>
                        </Tabs>
                        <Tabs value="both" className="w-full md:w-max">
                            <TabsHeader placeholder={undefined}
                                className="bg-gray-300 dark:bg-blue-gray-900 p-0"
                                indicatorProps={{
                                    className:
                                        "dark:bg-d-quaternary bg-blue-gray-100",
                                }}
                            >
                                {[
                                    {label: "Both", value: "both"},
                                    {label: "Enabled", value: "enabled"},
                                    {label: "Disabled", value: "disabled"}
                                ].map(({label, value}) => (
                                    <Tab placeholder={undefined} key={value} value={value} id={value} className={'dark:text-gray-200'}
                                         onClick={(event) => setStatusTab(event.currentTarget.id)}>
                                        &nbsp;&nbsp;{label}&nbsp;&nbsp;
                                    </Tab>
                                ))}
                            </TabsHeader>
                        </Tabs>
                        <div>
                            {/*TODO: Plugins file upload*/}
                            <Button
                                placeholder={undefined}
                                disabled={true}
                                className="flex items-center gap-3 dark:bg-d-quaternary/70" size="sm">
                                <FontAwesomeIcon className="h-4 w-4" icon={faPlugCirclePlus}/> <span
                                className={`text-xs`}>Add plugin</span>
                            </Button>
                        </div>
                    </div>
                </div>
            </CardHeader>
            <CardBody placeholder={undefined} className={`overflow-scroll px-0 max-h-[300px] rounded-b-2xl`}>
                <table className="w-full min-w-max table-auto text-center">
                    <thead>
                    <tr>
                        {["Plugin Name", "Status", "Type", ""].map((head) => (
                            <th
                                key={head}
                                className="border-y dark:border-blue-gray-700 border-blue-gray-100 bg-gray-200 p-3 dark:bg-blue-gray-900"
                            >
                                <Typography placeholder={undefined}
                                    variant="small"
                                    {...!darkMode && {color: "blue-gray"}}
                                    className="font-normal leading-none opacity-70 dark:text-white"
                                >
                                    {head}
                                </Typography>
                            </th>
                        ))}
                    </tr>
                    </thead>

                    <tbody>
                    {plugins.do().map((plugin) =>
                        <Row
                            key={plugin.id}
                            plugin={plugin}
                            pluginClass={plugins}
                            setHandle={setHandle}
                            setOpen={setOpen}
                        />)}
                    </tbody>
                </table>
            </CardBody>
        </Card>
    );
}

type RowProps = {
    plugin: IPlugin,
    setHandle: React.Dispatch<React.SetStateAction<() => void>>,
    setOpen: React.Dispatch<React.SetStateAction<boolean>>,
    pluginClass: PluginsSerializer,
}

const Row = memo(function ({plugin, pluginClass, setOpen, setHandle}: RowProps) {
    const {information, is_enable, type} = plugin;
    const classes = "p-4 ";

    const {darkMode} = useContext(darkModeContext);

    const [status, setStatus] = useState<boolean>(is_enable);
    const [loading, setLoading] = useState<boolean>(false);
    const alert = useContext(alertContext);
    const request = useRequest();
    const tdRef = useRef<HTMLTableDataCellElement>(null);
    const svgRef = useRef<SVGSVGElement>(null);
    const more = () => {
        svgRef.current?.classList.toggle('rotate-90');
        tdRef.current?.classList.toggle("left-0");
        tdRef.current?.classList.toggle("-left-[1100px]");
    }
    const changePluginStatus = async () => {
        setLoading(true);
        await request.put(`/api/plugins/${plugin.id}`, {is_enable: !status})
            .then(resposne => {
                pluginClass.update(resposne.data);
                setStatus(resposne.data.is_enable);
            })
            .catch(error => console.log(error.message))
        setLoading(false);
    };
    const deletePluginHandler = async () => {
        await request.delete(`/api/plugins/${plugin.id}`)
            .then(response => {
                if (response.status === 204) {
                    pluginClass.delete(plugin.id);
                }
            })
            .catch(error => {
                if (error.response.status === 400) {
                    alert(`Error 400: ${error.response.data.detail}`);
                }
                console.log(error.message)
            })
    }

    let plugin_type;
    switch (type) {
        case PTypes.MISSION_CONTROLLER:
            // @ts-ignore
            plugin_type = (<><FontAwesomeIcon icon={faListCheck} fade/> Mission</>);
            break;
        case PTypes.CONTROL_HELPER:
            plugin_type = (<><FontAwesomeIcon icon={faScrewdriverWrench} beatFade/> Helper</>);
            break
        case PTypes.AI_ALGORITHM:
            plugin_type = (<><FontAwesomeIcon icon={faMicrochip} bounce/> AI Algorithm</>);
            break;
    }
    return (
        <tr className={`even:bg-gray-200 dark:even:bg-blue-gray-900 relative overflow-hidden`}>
            <td className={classes}>
                <div className="flex items-center gap-3 justify-center">
                    <div className="flex flex-col">
                        <Typography placeholder={undefined}
                            variant="small"
                            {...!darkMode && {color: "blue-gray"}}
                            className="font-normal dark:text-white">
                            {information.name}
                        </Typography>
                        <Typography placeholder={undefined}
                            variant="small"
                            {...!darkMode && {color: "blue-gray"}}
                            className="font-normal opacity-70 dark:text-white"
                        >
                            {information.version}
                        </Typography>
                    </div>
                </div>
            </td>
            <td className={classes}>
                <div className="w-max flex gap-3 mx-auto">
                    <Chip
                        {...darkMode ? {variant: "filled"} : {variant: "ghost"}}
                        size="sm"
                        value={status ? "enabled" : "disabled"}
                        color={status ? "green" : "red"}
                    />
                </div>
            </td>
            <td className={classes}>
                <Typography placeholder={undefined}
                    variant="h6"
                    {...!darkMode && {color: "blue-gray"}}
                    className="font-normal px-5 flex justify-center gap-3 items-center dark:text-white"
                >
                    {plugin_type}
                </Typography>
            </td>
            <td className={`${classes} flex gap-2 justify-end`}>
                <Tooltip content={`More Information`}>
                    <IconButton placeholder={undefined} onClick={more}
                                className={`shadow dark:bg-d-quaternary/70`}
                                size={"sm"} {...!darkMode && {variant: "text"}}>
                        <FontAwesomeIcon
                            ref={svgRef}
                            className={`transition text-gray-800 font-semibold dark:text-gray-400`}
                            icon={faEllipsis}/>
                    </IconButton>
                </Tooltip>
                <Tooltip content={`${status ? "Disable" : "Enable"} ${information.name}`}>
                    <IconButton placeholder={undefined} onClick={changePluginStatus}
                                className={`shadow dark:bg-d-quaternary/70`}
                                size={"sm"} {...!darkMode && {variant: "text"}}>
                        {loading ? (
                            <svg className="animate-spin w-[14px] text-gray-800 dark:text-gray-400"
                                 xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor"
                                        strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor"
                                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                        ) : status ? (
                            <FontAwesomeIcon className="text-gray-800 dark:text-gray-400" icon={faPause}/>
                        ) : (
                            <FontAwesomeIcon className="text-gray-800 dark:text-gray-400" icon={faPlay}/>
                        )
                        }
                    </IconButton>
                </Tooltip>
                <Tooltip content={`Delete ${information.name}`}>
                    <IconButton placeholder={undefined}
                        className={`shadow dark:bg-d-quaternary/70`}
                        size={"sm"} {...!darkMode && {variant: "text"}}
                        onClick={() => {
                            setHandle(() => deletePluginHandler);
                            setOpen(true);
                        }}
                    >
                        <FontAwesomeIcon
                            className={`text-gray-800 font-semibold dark:text-gray-400`}
                            icon={faTrashCan}/>
                    </IconButton>
                </Tooltip>
            </td>
            <td ref={tdRef}
                className={'transition-[left] duration-700 dark:text-gray-100 absolute top-0 -left-[1100px] w-[calc(100%-140px)] h-full odd:bg-gray-200/80 dark:odd:bg-blue-gray-900/80 flex flex-col py-3 px-2 overflow-scroll gap-1'}>
                <span className={`text-sm text-left`} id={information.author}>
                    <span className={`font-bold`}>Author: </span>{information.author}
                </span>
                <span className={`text-sm text-left`}>
                    <span className={`font-bold`}>Description: </span>{information.description}
                </span>
            </td>
        </tr>
    );
});
