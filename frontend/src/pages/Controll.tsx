import {useNavigate, useParams} from "react-router-dom";
import {usePlugins, useRequest, useVehicle, useWebsocket} from "../components/Hooks";
import {IVehicleStatus} from "../types/Serializers";
import React, {memo, useContext, useEffect, useReducer, useState} from "react";
import {useRemoteComponent} from "../components/RemoteComponents";
import {ResponsiveGrid} from "../components/elements/ResponsiveGrid";
import {
    Button,
    Card, CardFooter,
    CardHeader,
    Chip,
    Dialog,
    DialogBody,
    IconButton,
    Tooltip,
    Typography
} from "@material-tailwind/react";
import DarkModeToggle, {darkModeContext} from "../components/elements/DarkModeToggle";
import Page from "../components/elements/Page";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faRightFromBracket} from "@fortawesome/free-solid-svg-icons";
import GPS from "../components/elements/vehicle_status/GPS";
import Battery from "../components/elements/vehicle_status/Battery";
import Mode from "../components/elements/vehicle_status/Mode";
import Arm from "../components/elements/vehicle_status/Arm";
import Alt from "../components/elements/vehicle_status/Altitude";


type Action = {
    type: "status" | "modes" | "log" | "ready_state",
    payload: any,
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


function reducer(state: IVehicle, action: Action): IVehicle {
    switch (action.type) {
        case "status":
            for (const [k,v] of Object.entries(action.payload)) {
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
                } else if (keys.length === 0 && state.status[k] != action.payload[k]) {
                    // @ts-ignore
                    state.status[k] = action.payload[k]
                }
            }
            if (state.status.armed && (state.status.location && state.status.location.alt >= 1)) {
                state.ready_state.level = ReadyStatus.READY
                state.ready_state.msg = "Flying"
            }
            return {...state};
        case "modes":
            return {...state, modes: action.payload}
        case "ready_state":
            if (action.payload.msg !== state.ready_state.msg) {
                if (action.payload.level === ReadyStatus.NOT_CONNECTED) {
                    state.status = {};
                }
                return {...state, ready_state: action.payload};
            }
            return state;
        case "log":
            console.log(action.payload.msg)
        default:
            return state
    }
}

export default function Controll() {
    const {id} = useParams();
    const [info] = useVehicle(Number(id));
    const [plugins] = usePlugins();

    const {darkMode} = useContext(darkModeContext);
    const navigate = useNavigate();
    const request = useRequest();
    const [socket, reconnect] = useWebsocket(`/ws/vehicles/${id}/status`);


    const [loading, setLoading] = useState<boolean>(false);
    const [open, setOpen] = useState<boolean>(false);

    const [vehicle, dispatch] = useReducer(reducer, initialStatus);
    // const [component_loading, err, Component] = useRemoteComponent(`${window.location.protocol}//${window.location.hostname}:8000/static/frontend/js/main.js`);
    const breakpoints = {lg: 1200, md: 996, sm: 768, xs: 480};
    const cols = {lg: 8, md: 6, sm: 4, xs: 3};
    const rowHeight = {lg: 120, md: 100, sm: 80, xs: 60};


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
        <Page>
            <Card
                variant={'filled'}
                className={`px-5 py-3 w-[calc(100%+15px)] fixed z-20 dark:bg-d-secondary shadow-[2px_2px_30px_#c9c9c9] dark:shadow-[2px_2px_30px_rgba(0,0,0,0.75)]`}>
                <div
                    className={`absolute w-2/3 h-full top-0 left-0 bg-gradient-to-r via-transparent ${ready_status_color}`}></div>
                <div className={'flex justify-between items-center z-10 gap-5'}>
                    <div className={'flex-1 flex justify-between items-center'}>
                        <div>
                            <Typography variant="h4" {...!darkMode && {color: "blue-gray"}}
                                        className={`dark:text-gray-300`}>
                                {info?.name}
                            </Typography>
                            <Typography variant="small" {...!darkMode && {color: "blue-gray"}}
                                        className="font-normal dark:text-gray-300">
                                {vehicle.ready_state.msg}
                            </Typography>
                        </div>
                        <div className={'flex justify-start items-center gap-3'}>

                            <Battery battery={vehicle.status?.battery} />
                            <GPS gps={vehicle.status?.gps_0} />
                            <Alt alt={vehicle.status?.location?.alt}/>
                            <Mode mode={vehicle.status?.mode} modes={vehicle.modes}/>
                            <Arm armed={vehicle.status?.armed} ready_state={vehicle.ready_state.level}/>
                        </div>
                    </div>
                    <div className={`flex gap-2 justify-end mr-3`}>
                        <DarkModeToggle/>
                        <Tooltip content={`Goto Dashboard`}>
                            <IconButton onClick={() => {
                                navigate("/dashboard")
                            }}
                                        className={`shadow dark:bg-d-quaternary/70`}
                                        size={"sm"} {...!darkMode && {variant: "text"}}>
                                <FontAwesomeIcon
                                    className={`text-gray-800 dark:text-gray-400`}
                                    icon={faRightFromBracket}/>
                            </IconButton>
                        </Tooltip>
                        <div className={'border-l-2 pl-2 border-gray-400'}>
                            <Button
                                className={`flex items-center gap-3 w-fit dark:bg-d-quaternary/70`}
                                size={'sm'}
                                disabled={loading}
                                onClick={async () => {
                                    if (socket) {
                                        setOpen(true);
                                    } else {
                                        setLoading(true);
                                        await request.post(`/api/vehicles/${id}/connection`).then(response => {
                                            if (response.status === 204) {
                                                dispatch({
                                                    type: "ready_state", payload: {
                                                        level: ReadyStatus.WAITING_TO_BE_READY,
                                                        msg: "Reconnecting..."
                                                    }
                                                })
                                                reconnect()
                                            }
                                        })
                                        setLoading(false);
                                    }
                                }}>
                                {loading ? (
                                    <>connecting
                                        <svg className="animate-spin w-[14px] text-white dark:text-gray-400"
                                             xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor"
                                                    strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor"
                                                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                    </>
                                ) : socket ? "Disconnect" : "Reconnect"
                                }
                            </Button>
                        </div>
                    </div>
                </div>
            </Card>
            <div className={`m-3 mt-[90px]`}>
                {/*<ResponsiveGrid breakpoints={breakpoints} cols={cols} rowHeight={rowHeight}>*/}
                {/*    <span>hello</span>*/}
                {/*    <span>this</span>*/}
                {/*    <span>is</span>*/}
                {/*    <span>responsive</span>*/}
                {/*    <span>grid</span>*/}
                {/*</ResponsiveGrid>*/}
                {/*<GridLayout*/}
                {/*  className="layout"*/}
                {/*  layout={layout}*/}
                {/*  cols={cols[currentBreakpoint]}*/}
                {/*  rowHeight={rowHeight[currentBreakpoint]}*/}
                {/*  width={window.innerWidth}*/}
                {/*  resizeHandles={['se']} // Allow resizing from the bottom-right corner*/}
                {/*>*/}
                {/*          <Card*/}
                {/*              className={`w-full row-span-4 dark:bg-d-secondary ${!socket && "opacity-60 cursor-progress"} shadow-[2px_2px_30px_#c9c9c9] dark:shadow-[2px_2px_30px_rgba(0,0,0,0.75)]`}>*/}
                {/*              <div>*/}
                {/*                  <ul>*/}
                {/*                      <li>Motors: {vehicle.status?.armed ? "Arm" : "Disarm"}</li>*/}
                {/*                      <li>Mode: {vehicle.status?.mode}</li>*/}
                {/*                      <li>Location Alt: {vehicle.status?.location?.alt}</li>*/}
                {/*                      <li>Location Lat: {vehicle.status?.location?.lat}</li>*/}
                {/*                      <li>Location Lon: {vehicle.status?.location?.lon}</li>*/}
                {/*                      <li>Airspeed: {vehicle.status?.airspeed}</li>*/}
                {/*                      <li>Heading: {vehicle.status?.heading}</li>*/}
                {/*                      <li>GPS: {`${vehicle.status?.gps_0?.epv}, ${vehicle.status?.gps_0?.eph}, ${vehicle.status?.gps_0?.fix_type}, ${vehicle.status?.gps_0?.satellites_visible}`}</li>*/}
                {/*                      <li>Battery Voltage: {vehicle.status?.battery?.voltage}</li>*/}
                {/*                      <li>Battery Current: {vehicle.status?.battery?.current}</li>*/}
                {/*                      <li>Attitude pitch: {vehicle.status?.attitude?.pitch}</li>*/}
                {/*                      <li>Attitude yaw: {vehicle.status?.attitude?.yaw}</li>*/}
                {/*                      <li>Attitude roll: {vehicle.status?.attitude?.roll}</li>*/}
                {/*                  </ul>*/}
                {/*              </div>*/}

                {/*          </Card>*/}
                {/*          <Card*/}
                {/*              key={'b'}*/}
                {/*              className={`w-full row-span-4 dark:bg-d-secondary ${!socket && "opacity-60 cursor-progress"} shadow-[2px_2px_30px_#c9c9c9] dark:shadow-[2px_2px_30px_rgba(0,0,0,0.75)]`}>*/}
                {/*              <Button onClick={reconnect}>Reconnect</Button>*/}
                {/*              <Select disabled={socket === null} onChange={(value) => {*/}
                {/*                  if (value !== undefined) {*/}
                {/*                      socket?.send(JSON.stringify({*/}
                {/*                          type: "mode",*/}
                {/*                          payload: value,*/}
                {/*                      }))*/}
                {/*                  }*/}
                {/*              }}>*/}
                {/*                  {vehicle.modes !== undefined ? vehicle.modes.map((value_, index) => (*/}
                {/*                      <Option key={value_ + index} value={value_}>{value_}</Option>*/}
                {/*                  )) : (*/}
                {/*                      <Option disabled={true}>Loading...</Option>*/}
                {/*                  )}*/}
                {/*              </Select>*/}
                {/*              <Select disabled={socket === null} onChange={(value) => {*/}
                {/*                  if (value !== undefined) {*/}
                {/*                      socket?.send(JSON.stringify({*/}
                {/*                          type: "mission",*/}
                {/*                          payload: value,*/}
                {/*                      }))*/}
                {/*                  }*/}
                {/*              }}>*/}
                {/*                  {plugins !== undefined ? plugins.filter(plugin => plugin.type === PTypes.DRONE_MISSION_CONTROLLER && plugin.is_enable).map((plugin, index) => (*/}
                {/*                      <Option key={plugin.information.name + index}*/}
                {/*                              value={plugin.id.toString()}>{plugin.information.name}</Option>*/}
                {/*                  )) : (*/}
                {/*                      <Option disabled={true}>Loading...</Option>*/}
                {/*                  )}*/}
                {/*              </Select>*/}
                {/*          </Card>*/}
                {/*      <div key={'c'}>*/}
                {/*          Hello world*/}
                {/*      </div>*/}
                {/*      </GridLayout>*/}
            </div>
            <ConfirmDialog vehicle_id={id!} state={{open, setOpen}} />
        </Page>

    )
}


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
        await request.delete(`/api/vehicles/${id}/connection`)
        handleOpen();
    }
    return (
        <Dialog
            size="md"
            open={open}
            handler={handleOpen}
            className="bg-transparent shadow-none"
        >
            <Card className="mx-auto w-full dark:bg-d-secondary" >
                <CardHeader
                    variant="gradient"
                    {...!darkMode && {color: "red"}}
                    className="mb-4 grid h-24 place-items-center dark:bg-red-800/90"
                >
                    <Typography variant="h4" color="white" className={'text-center'}>
                        Communication Disconnect Confirm
                    </Typography >
                </CardHeader >
                <DialogBody divider className={'text-center dark:border-blue-gray-600 dark:text-white'} >
                    Are you sure you want to disconnect communication between server and vehicle ?
                </DialogBody >
                <CardFooter className="pt-3" >
                    <Button onClick={handleClick} {...!darkMode && {variant: "gradient"}} fullWidth
                            className={`flex justify-center items-center gap-3 dark:bg-d-quaternary/70`}
                            disabled={loading}> {!loading ? "Disconnect" : (
                        <>
                            Loading <svg className="animate-spin  h-4 w-4 text-white"
                                         xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor"
                                    strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor"
                                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        </>
                    )}
                    </Button>
                </CardFooter >
            </Card >
        </Dialog >
    );
});