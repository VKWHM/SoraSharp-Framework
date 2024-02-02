import {useNavigate, useParams} from "react-router-dom";
import {useRequest, useVehicle, useWebsocket} from "$/components/utils/Hooks.tsx";
import {IVehicleStatus} from "$/types/Serializers.ts";
import React, {memo, useContext, useEffect, useReducer, useState} from "react";
import {ResponsiveGrid} from "$/components/elements/ResponsiveGrid.tsx";
import {
    Button,
    Card,
    CardFooter,
    CardHeader,
    Dialog,
    DialogBody,
    Drawer,
    IconButton,
    List,
    ListItem,
    ListItemPrefix,
    Tooltip,
    Typography
} from "@material-tailwind/react";
import DarkModeToggle from "$/components/elements/DarkModeToggle";
import Page from "$/components/elements/Page";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {
    faLock,
    faRightFromBracket,
    faSliders,
    faSquareMinus,
    faSquarePlus,
    faUnlockKeyhole,
    faXmark
} from "@fortawesome/free-solid-svg-icons";
import GPS from "$/components/elements/vehicle/GPS";
import Battery from "$/components/elements/vehicle/Battery";
import Mode from "$/components/elements/vehicle/Mode";
import Arm from "$/components/elements/vehicle/Arm";
import Alt from "$/components/elements/vehicle/Altitude";
import Logs from "$/components/elements/vehicle/Logs";
import MissionControl from "$/components/elements/vehicle/MissionControl.tsx";
import {darkModeContext, layoutContext, socketContext} from "$/components/utils/Contexts";
import ReactGridLayout from "react-grid-layout";
import {RemoteComponentsClass, useRCPlugins} from "$/components/classes/RemoteComponentsClass";

export type Message<T = any> = {
    type: "status" | "modes" | "log" | "ready_state" | "mission",
    payload: T,
}

export const enum ReadyStatus {
    NOT_CONNECTED = 0,
    WAITING_TO_BE_READY,
    READY,
}

interface IVehicle {
    connected: boolean,
    status: IVehicleStatus,
    modes?: string[],
    ready_state: {
        level: ReadyStatus,
        msg: string,
    }
}

const initialStatus: IVehicle = {
    connected: false,
    ready_state: {
        level: ReadyStatus.NOT_CONNECTED,
        msg: "Not connected yet"
    },
    status: {},

}

function areValuesEqual(objA: Record<any, any>, objB: Record<any, any>, fixedKeys: Array<any>) {
    for (const key of fixedKeys) {
        if (objA[key] !== objB[key]) {
            return false;
        }
    }
    return true;
}


function reducer(state: IVehicle, action: Message): IVehicle {
    switch (action.type) {
        case "status":
            for (const [k] of Object.entries(action.payload)) {
                const keys = Object.keys(action.payload[k])
                // @ts-ignore
                if (state.status[k] === undefined) {
                    // @ts-ignore
                    state.status[k] = action.payload[k]
                    // @ts-ignore
                } else if (keys.length !== 0 && !areValuesEqual(state.status[k], action.payload[k], keys)) {
                    // @ts-ignore
                    state.status[k] = action.payload[k]
                    // @ts-ignore
                } else if (keys.length === 0 && state.status[k] !== action.payload[k]) {
                    // @ts-ignore
                    state.status[k] = action.payload[k]
                }
            }
            return {...state};
        case "modes":
            return {...state, modes: action.payload}
        case "ready_state":
            if (action.payload.msg !== state.ready_state.msg) {
                if (action.payload.level === ReadyStatus.NOT_CONNECTED) {
                    state.status = {};
                    return {...state, ready_state: action.payload};
                }
                return {...state, ready_state: action.payload};
            }
            return state;
        default:
            return state
    }
}

export default function Control() {
    const [layouts, setLayouts] = useState<any>({});
    const addLayout = (name: string, layout: ReactGridLayout.Layout) => {
        // @ts-ignore
        setLayouts(prev => ({...prev, [name]: layout}));
    }
    const removeLayout = (name: string) => {
        // @ts-ignore
        setLayouts(prev => {
            const {[name]: _, ...rest} = prev;
            return rest;
        });
    }
    const {id} = useParams();
    const [info] = useVehicle(Number(id));
    const components = useRCPlugins(info);

    const {darkMode} = useContext(darkModeContext);
    const navigate = useNavigate();
    const request = useRequest();
    const [socket, reconnect] = useWebsocket(`/ws/vehicles/${id}/status`);


    const [loading, setLoading] = useState<boolean>(false);
    const [open, setOpen] = useState<boolean>(false);
    const [openPDrawer, setOpenPDrawer] = useState<boolean>(false);
    const [pin, setPin] = useState<boolean>(true);

    const [vehicle, dispatch] = useReducer(reducer, initialStatus);


    const breakpoints = {lg: 1200, md: 996, sm: 768, xs: 480};
    const cols = {lg: 8, md: 6, sm: 4, xs: 3};
    const rowHeight = {lg: 160, md: 160, sm: 160, xs: 160};
    const layout: ReactGridLayout.Layout[] = [
        {i: "key_1", x: 0, y: 0, w: 4, h: 1, minW: 4},
        {i: "key_2", x: 0, y: 0, w: 4, h: 1, minW: 4}
    ]


    const modes = {
        interval: undefined,
        start: () => {
            // @ts-ignore
            modes.interval = setInterval(modes.fetch_modes, 2000);
        },
        fetch_modes: () => {
            socket!.send(JSON.stringify({get: "modes"}))
            if (vehicle.modes !== undefined) {
                modes.stop()
            }
        },
        stop: () => {
            clearInterval(modes.interval);
        }
    }
    let ready_status_color: string;
    switch (vehicle.ready_state.level) {
        case ReadyStatus.READY:
            ready_status_color = `from-green-500 ${darkMode && "from-green-600"} animate-green-wave`;
            break;
        case ReadyStatus.WAITING_TO_BE_READY:
            ready_status_color = `from-yellow-500 ${darkMode && "from-yellow-900"} animate-yellow-wave`;
            break;
        case ReadyStatus.NOT_CONNECTED:
            ready_status_color = `from-red-500 ${darkMode && "from-red-600"} animate-red-wave`;
            break;
    }
    useEffect(() => {
        if (socket !== null) {
            modes.start()
            socket.addEventListener("close", () => {
                dispatch({
                    type: "ready_state", payload: {
                        level: ReadyStatus.NOT_CONNECTED,
                        msg: "Communication Lost"
                    }
                })
                modes.stop()
            })
            socket.addEventListener("message", (event) => {
                dispatch(JSON.parse(event.data));
            });
        }
    }, [socket]);
    return (
        <Page >
            <Card
                variant={'filled'}
                className={`px-5 py-3 w-[calc(100%+15px)] fixed z-20 dark:bg-d-secondary shadow-[2px_2px_30px_#c9c9c9] dark:shadow-[2px_2px_30px_rgba(0,0,0,0.75)]`}
                placeholder={undefined}>
                <div
                    className={`absolute w-2/3 h-full top-0 left-0 bg-gradient-to-r via-transparent ${ready_status_color}`} ></div >
                <div className={'flex justify-between items-center z-10 gap-5'} >
                    <div className={'flex-1 flex justify-between items-center'} >
                        <div >
                            <Typography placeholder={undefined}
                                        variant="h4" {...!darkMode && {color: "blue-gray"}}
                                        className={`dark:text-gray-300`} >
                                {info?.name || "..."}
                            </Typography >
                            <Typography placeholder={undefined}
                                        variant="small" {...!darkMode && {color: "blue-gray"}}
                                        className="font-normal dark:text-gray-300" >
                                {vehicle.ready_state.msg}
                            </Typography >
                        </div >
                        <div className={'flex justify-start items-center gap-3'} >

                            <Battery battery={vehicle.status?.battery} />
                            <GPS gps={vehicle.status?.gps_0} />
                            <Alt alt={vehicle.status?.location?.alt} />
                            <Mode mode={vehicle.status?.mode} modes={vehicle.modes} />
                            <Arm armed={vehicle.status?.armed} ready_state={vehicle.ready_state.level} />
                        </div >
                    </div >
                    <div className={`flex gap-2 justify-end mr-3`} >
                        <DarkModeToggle />
                        <Tooltip content={`${pin ? "Unlock" : "Lock"} Grid`} >
                            <IconButton placeholder={undefined} onClick={() => {
                                setPin(prev => !prev);
                            }}
                                        className={`shadow dark:bg-d-quaternary/70`}
                                        size={"sm"} {...!darkMode && {variant: "text"}}>
                                <FontAwesomeIcon
                                    className={`text-gray-800 dark:text-gray-400`}
                                    icon={pin ? faLock : faUnlockKeyhole} />
                            </IconButton >
                        </Tooltip >
                        <Tooltip content={`Plugins Settings`} >
                            <IconButton placeholder={undefined} onClick={() => {
                                setOpenPDrawer(true);
                            }}
                                        className={`shadow dark:bg-d-quaternary/70`}
                                        size={"sm"} {...!darkMode && {variant: "text"}}>
                                <FontAwesomeIcon
                                    className={`text-gray-800 dark:text-gray-400`}
                                    icon={faSliders} />
                            </IconButton >
                        </Tooltip >
                        <Tooltip content={`Goto Dashboard`} >
                            <IconButton placeholder={undefined} onClick={() => {
                                navigate("/dashboard");
                            }}
                                        className={`shadow dark:bg-d-quaternary/70`}
                                        size={"sm"} {...!darkMode && {variant: "text"}}>
                                <FontAwesomeIcon
                                    className={`text-gray-800 dark:text-gray-400`}
                                    icon={faRightFromBracket} />
                            </IconButton >
                        </Tooltip >
                        <div className={'border-l-2 pl-2 border-gray-400'} >
                            <Button
                                className={`flex items-center gap-3 w-fit dark:bg-d-quaternary/70`}
                                size={'sm'}
                                disabled={loading}
                                onClick={async () => {
                                    if (socket) {
                                        setOpen(true);
                                    } else {
                                        setLoading(true);
                                        await request.post(`/api/vehicles/${id}/connection`)
                                            .then(response => {
                                                if (response.status === 204) {
                                                    dispatch({
                                                        type: "ready_state", payload: {
                                                            level: ReadyStatus.WAITING_TO_BE_READY,
                                                            msg: "Reconnecting..."
                                                        }
                                                    });
                                                    reconnect();
                                                }
                                            })
                                            .catch(error => console.log(error.message));

                                        setLoading(false);
                                    }
                                }} placeholder={undefined} >
                                {loading ? (
                                    <>connecting
                                        <svg className="animate-spin w-[14px] text-white dark:text-gray-400"
                                             xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" >
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor"
                                                    strokeWidth="4" ></circle >
                                            <path className="opacity-75" fill="currentColor"
                                                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" ></path >
                                        </svg >
                                    </>
                                ) : socket ? "Disconnect" : "Reconnect"
                                }
                            </Button >
                        </div >
                    </div >
                </div >
            </Card >
            <div className={`m-3 mt-[120px]`} >
                <socketContext.Provider value={{socket}} >
                    <layoutContext.Provider value={{layouts, addLayout, removeLayout}} >
                        <ResponsiveGrid breakpoints={breakpoints} cols={cols} rowHeight={rowHeight}
                                        layout={layout.concat(Object.keys(layouts).sort().map((name) => layouts[name]))}
                                        pin={pin} >
                            <Logs />
                            <MissionControl alt={vehicle.status?.location?.alt}
                                            ready_status={vehicle.ready_state.level} vehicle={info}
                                            ready_for_fly={vehicle.status?.armed === true && vehicle.status.mode?.includes("GUIDED") === true} />
                            {components.is(true).map(component => (
                                <React.Fragment key={component.app_name + "_card202G"}>
                                    <Typography placeholder={undefined}
                                                key={component.app_name + "_label"}
                                                variant="small" {...!darkMode && {color: "gray"}}
                                                className={"absolute -top-2 bg-clip-border dark:bg-d-secondary bg-white rounded-t-xl py-[1px] px-2 left-0 font-normal dark:text-gray-400 -z-10"} >
                                        {component.name}
                                    </Typography >
                                    {component.component}
                                </React.Fragment >
                            ))}
                        </ResponsiveGrid >
                    </layoutContext.Provider >
                </socketContext.Provider >
            </div >
            <ConfirmDialog vehicle_id={id!} state={{open, setOpen}} />
            <PluginsDrawer open={openPDrawer} RemoteComponentsClass={components} setOpen={setOpenPDrawer} />
        </Page >

    )
}

type PluginsDrawerProps = {
    open: boolean,
    setOpen: React.Dispatch<React.SetStateAction<boolean>>
    RemoteComponentsClass: RemoteComponentsClass
}

const PluginsDrawer = memo(function PluginsDrawer({open, setOpen, RemoteComponentsClass: cClass}: PluginsDrawerProps) {
    const {darkMode} = useContext(darkModeContext);
    return (
        <Drawer open={open} className={'p-4 dark:bg-d-secondary'} onClose={() => setOpen(false)}
                placeholder={undefined} >
            <div className="mb-6 flex items-center justify-between border-b border-blue-gray-100 pb-2" >
                <Typography placeholder={undefined}
                            variant="h4" {...!darkMode && {color: "blue-gray"}}
                            className={`dark:text-gray-300 italic`} >
                    S# Framework
                </Typography >
                <IconButton placeholder={undefined} variant="text" color="blue-gray"
                            onClick={() => {
                                setOpen(false);
                            }}
                            className={`shadow dark:bg-d-quaternary/70`}
                            size={"sm"} {...!darkMode && {variant: "text"}}>
                    <FontAwesomeIcon
                        size={"xl"}
                        className={`text-gray-800 dark:text-gray-400`}
                        icon={faXmark} />
                </IconButton >
            </div >
            <List placeholder={undefined} >
                {cClass.components.map((component, index) => (
                    <ListItem
                        key={"drawer_list_item_" + index}
                        onClick={() => {
                            component.set(!component.status);
                        }}
                        className={`hover:bg-gray-300 focus:bg-gray-300 dark:hover:bg-blue-gray-300 dark:hover:text-white dark:focus:bg-blue-gray-300 dark:focus:text-white`}
                        placeholder={undefined} >
                        <ListItemPrefix placeholder={undefined} >
                            {component.status ? (
                                <FontAwesomeIcon icon={faSquareMinus} color={darkMode ? "lightcoral" : "red"} />
                            ) : (
                                <FontAwesomeIcon icon={faSquarePlus} color={darkMode ? "lightgreen" : "green"} />
                            )}
                        </ListItemPrefix >
                        <Typography placeholder={undefined}
                                    variant={"h6"} {...!darkMode && {color: "blue-gray"}}
                                    className={`${component.status ? "" : "opacity-50"} dark:text-gray-300`} >
                            {component.name}
                        </Typography >
                    </ListItem >
                ))}
            </List >
        </Drawer >
    );
});

type ConfirmProps = {
    vehicle_id: string,
    state: {
        open: boolean,
        setOpen: React.Dispatch<React.SetStateAction<boolean>>,
    },
}

const ConfirmDialog = memo(({vehicle_id: id, state: {open, setOpen}}: ConfirmProps) => {
    const [loading, setLoading] = useState<boolean>(false);
    const {darkMode} = useContext(darkModeContext);
    const handleOpen = () => setOpen(!open)
    const request = useRequest();
    const handleClick = async () => {
        setLoading(true);
        await request.delete(`/api/vehicles/${id}/connection`).catch(error => console.log(error.message))
        setLoading(false);
        handleOpen();
    }
    return (
        <Dialog
            size="md"
            open={open}
            handler={handleOpen}
            className="bg-transparent shadow-none" placeholder={undefined}        >
            <Card className="mx-auto w-full dark:bg-d-secondary" placeholder={undefined} >
                <CardHeader
                    placeholder={undefined} variant="gradient"
                    {...!darkMode && {color: "red"}}
                    className="mb-4 grid h-24 place-items-center dark:bg-red-800/90"                >
                    <Typography variant="h4" color="white" className={'text-center'}
                                placeholder={undefined} >
                        Communication Disconnect Confirm
                    </Typography >
                </CardHeader >
                <DialogBody divider className={'text-center dark:border-blue-gray-600 dark:text-white'}
                            placeholder={undefined} >
                    Are you sure you want to disconnect communication between server and vehicle ?
                </DialogBody >
                <CardFooter className="pt-3" placeholder={undefined} >
                    <Button placeholder={undefined}
                            onClick={handleClick} {...!darkMode && {variant: "gradient"}} fullWidth
                            className={`flex justify-center items-center gap-3 dark:bg-d-quaternary/70`}
                            disabled={loading} > {!loading ? "Disconnect" : (
                        <>
                            Loading <svg className="animate-spin  h-4 w-4 text-white"
                                         xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" >
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor"
                                    strokeWidth="4" ></circle >
                            <path className="opacity-75" fill="currentColor"
                                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" ></path >
                        </svg >
                        </>
                    )}
                    </Button >
                </CardFooter >
            </Card >
        </Dialog >
    );
});

