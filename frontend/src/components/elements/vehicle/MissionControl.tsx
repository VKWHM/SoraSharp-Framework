import {useContext, useEffect, useMemo, useState} from "react";
import {Button, Option, Select, Step, Stepper, Typography} from "@material-tailwind/react";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faGear, faPlaneArrival, faPlaneDeparture} from "@fortawesome/free-solid-svg-icons";
import {Message, ReadyStatus} from "$/pages/Control.tsx";
import {usePlugins, useRequest} from "$/components/utils/Hooks";
import {darkModeContext, socketContext} from "$/components/utils/Contexts";
import {IMission, IVehicleInfo, PTypes} from "$/types/Serializers";
import {isAxiosError} from "axios";

type Props = {
    vehicle?: IVehicleInfo,
    ready_status?: ReadyStatus,
    ready_for_fly?: boolean,
    alt?: number,
}
export default function MissionControl({vehicle, ready_status: status, ready_for_fly, alt}: Props) {
    const {darkMode} = useContext(darkModeContext);
    const {socket} = useContext(socketContext);
    const plugins = usePlugins();
    const request = useRequest();
    const [mission, setMission] = useState<IMission>({})
    const [selectBox, setSelectBox] = useState({
        error: false,
    });


    useEffect(() => {
        if (socket !== null) {
            socket.addEventListener("message", (event) => {
                const message: Message<IMission> = JSON.parse(event.data)
                if (message.type === 'mission') {
                    if (message.payload.mission_plugin_id !== undefined && plugins.state !== undefined) {
                        message.payload.mission_plugin_name = plugins.get(message.payload.mission_plugin_id)?.information.name;
                    }
                    setMission(prev => ({...prev, ...message.payload}));
                }
            })
        } else {
            setMission({})
        }
    }, [socket]);
    return useMemo(() => (
        <div className={`w-full h-full flex items-start justify-between gap-3 p-1 `}>
            <div className={'max-w-[220px] flex flex-wrap gap-4 items-center h-full justify-center'}>
                <Select
                    error={selectBox.error}
                    className={`dark:text-gray-300 ${(ReadyStatus.NOT_CONNECTED === status || mission.started) ? "opacity-70 pointer-events-none dark:bg-blue-gray-700/60 dark:border-blue-gray-700/60 bg-blue-gray-100/70 border-blue-gray-100/70" : ""}`}
                    menuProps={{className: "max-h-20 dark:bg-d-secondary dark:border-d-secondary dark:text-gray-300 z-[9999] "}}
                    color={'green'}
                    label="Mission Plans"
                    size="lg"
                    onChange={async value => {
                        await request.post(`/api/vehicles/${vehicle?.id}/command`, {
                            command: "set_mission",
                            id: +value!
                        })
                            .then(response => {
                                if (response.status === 202 && selectBox.error) {
                                    setSelectBox({...selectBox, error: false});
                                }
                            })
                            .catch(error => {
                                if (isAxiosError(error)) {
                                    if (error.response?.status === 451) {
                                        setSelectBox({...selectBox, error: true});
                                    }
                                }
                            })
                    }}
                >
                    {plugins.state && vehicle ? plugins
                        .type(PTypes.MISSION_CONTROLLER)
                        .is(true)
                        .vehicle(vehicle.type)
                        .do()
                        .map(plugin => (
                            <Option
                                className={"hover:bg-gray-300 focus:bg-gray-300 dark:hover:bg-blue-gray-300 dark:hover:text-white dark:focus:bg-blue-gray-300 dark:focus:text-white"}
                                key={"plugin_id_" + plugin.id}
                                value={plugin.id.toString()}>{plugin.information.name}</Option>
                        )) : (
                        <Option
                            className={"hover:bg-gray-300 focus:bg-gray-300 dark:hover:bg-blue-gray-300 dark:hover:text-white dark:focus:bg-blue-gray-300 dark:focus:text-white"}
                            key={"plugin_id_"}>Loading...</Option>
                    )}
                </Select>
                <Button
                    disabled={!ready_for_fly || mission.mission_plugin_id === undefined || selectBox.error || mission.started}
                    color={'green'}
                    variant={'gradient'}
                    size={'sm'}
                    onClick={async () => {
                        if (!mission.started && mission.mission_plugin_id !== undefined) {
                            await request.post(`/api/vehicles/${vehicle?.id}/command`, {command: "start_mission"})
                                .catch(error => {
                                    if (isAxiosError(error)) {
                                        if (error.response?.status === 451) {
                                            console.log(error.response.data?.detail)
                                        }
                                    }
                                })
                        }
                    }}>
                    Start
                </Button>
                <Button
                    disabled={!mission.started}
                    color={'red'}
                    variant={'gradient'}
                    size={'sm'}
                    onClick={async () => {
                        await request.post(`/api/vehicles/${vehicle?.id}/command`, {command: "cancel"})
                            .catch(error => {
                                if (isAxiosError(error)) {
                                    if (error.response?.status === 451) {
                                        console.log(error.response.data.detail)
                                    }
                                }
                            })
                    }}>
                    Cancel
                </Button>
            </div>

            <div className={'flex-1 min-w-[230px] flex flex-col gap-3 h-full justify-center'}>
                <Stepper

                    activeStep={!mission.started ? 0 : (mission.current_step === 1
                        ? (mission.takeoff_alt !== undefined ? (alt! / mission.takeoff_alt!) : 0)
                        : (((mission.current_step! - 1) / (mission.total_steps! - 1)) + 1))}
                    lineClassName={"dark:bg-blue-gray-200"}
                    activeLineClassName={"dark:bg-blue-gray-800"}
                >
                    <Step className={'dark:bg-blue-gray-200 text-gray-900'}
                          activeClassName={'dark:ring-0 dark:!bg-blue-gray-800 !text-gray-300'}
                          completedClassName={'dark:ring-0 dark:!bg-blue-gray-800 !text-gray-300'}
                    >
                        <FontAwesomeIcon icon={faPlaneDeparture}/>
                    </Step>
                    <Step className={'dark:bg-blue-gray-200 text-gray-900 relative'}
                          activeClassName={'dark:ring-0 dark:!bg-blue-gray-800 !text-gray-300'}
                          completedClassName={'dark:ring-0 dark:!bg-blue-gray-800 !text-gray-300'}
                    >
                        <FontAwesomeIcon icon={faGear} spin={mission.started && mission.current_step !== 1}
                                         className={'absolute top-[7px] left-[7px]'}/>
                        <FontAwesomeIcon icon={faGear} spin={mission.started && mission.current_step !== 1} spinReverse
                                         className={'absolute bottom-[7px] right-[7px]'} size={'sm'}/>
                    </Step>
                    <Step className={'dark:bg-blue-gray-200 text-gray-900'}
                          activeClassName={'dark:ring-0 dark:!bg-blue-gray-800 !text-gray-300'}
                          completedClassName={'dark:ring-0 dark:!bg-blue-gray-800 !text-gray-300'}
                    >
                        <FontAwesomeIcon icon={faPlaneArrival}/>
                    </Step>
                </Stepper>
                <Typography variant={'small'} {...!darkMode && {color: "blue-gray"}}
                            className="font-normal dark:text-gray-300 px-2">
                    {(mission.started && mission.step_info) ? mission.step_info : "Change mode to GUIDED and ARM vehicle to start Mission."} </Typography>
            </div>
        </div>
    ), [socket, vehicle, status, ready_for_fly, mission, selectBox, darkMode, alt]);

}