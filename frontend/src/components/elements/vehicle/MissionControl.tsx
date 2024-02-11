import React, {useContext, useEffect, useMemo, useState} from "react";
import {
    Button,
    Card,
    CardBody,
    CardFooter,
    CardHeader,
    Checkbox,
    Dialog,
    Input,
    List,
    ListItem,
    ListItemPrefix,
    Option,
    Select,
    Step,
    Stepper,
    Typography,
} from "@material-tailwind/react";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faCircleExclamation, faGear, faPlaneArrival, faPlaneDeparture} from "@fortawesome/free-solid-svg-icons";
import {usePlugins, useRequest} from "$/components/utils/Hooks";
import {darkModeContext, socketContext} from "$/components/utils/Contexts";
import {
    ILocation,
    IMission,
    IMissionRequirements,
    IPlugin,
    IReadiness,
    IVehicleInfo,
    PTypes,
    ReadyStatus
} from "$/types/Serializers";
import {isAxiosError} from "axios";

type Props = {
    vehicle?: IVehicleInfo,
}

type MissionControlState = & {
    mission?: Partial<IMission>
    location?: ILocation
    readiness?: IReadiness
}
export default function MissionControl({vehicle}: Props) {
    const {darkMode} = useContext(darkModeContext);
    const {socket} = useContext(socketContext);
    const plugins = usePlugins();
    const request = useRequest();
    const [collection, setCollection] = useState<MissionControlState>({});
    const [dialogData, setDialogData] = useState<IMissionRequirements>()
    const [plugin, setPlugin] = useState<IPlugin>()
    const [open, setOpen] = useState(false);
    const [selectBox, setSelectBox] = useState({
        error: false,
    });


    useEffect(() => {
        if (socket !== null) {
            socket.addEventListener("message", (event) => {
                try {
                    const message = JSON.parse(event.data) as MissionControlState
                    const out: MissionControlState = {};
                    if (message.mission) {
                        if (message.mission.mission_plugin_id !== undefined && plugins.state !== undefined) {
                            message.mission.mission_plugin_name = plugins.get(message.mission.mission_plugin_id)?.information.name;
                        }
                        out.mission = message.mission;
                    }
                    if (message.location) {
                        out.location = message.location;
                    }
                    if (message.readiness) {
                        out.readiness = message.readiness;
                    }
                    setCollection(prev => ({...prev, ...out}));
                } catch (e) {
                    console.error(e);
                    return
                }
            })
        } else {
            setCollection({})
        }
    }, [socket]);
    return (
        <>
            {useMemo(() => (
                <DialogWithForm data={{requirements: dialogData!, setRequirements: setDialogData}} plugin={plugin!}
                                id={vehicle?.id} setSelectBox={setSelectBox}
                                state={{open, setOpen}}/>), [open, dialogData])}
            <div className={`w-full h-full flex items-start justify-between gap-3 p-1 `}>
                <div className={'max-w-[220px] flex flex-wrap gap-4 items-center h-full justify-center'}>
                    <Select
                        placeholder={undefined}
                        error={selectBox.error}
                        className={`dark:text-gray-300 ${((!collection.readiness || ReadyStatus.NOT_CONNECTED === collection.readiness?.level) || collection.mission?.started) ? "opacity-70 pointer-events-none dark:bg-blue-gray-700/60 dark:border-blue-gray-700/60 bg-blue-gray-100/70 border-blue-gray-100/70" : ""}`}
                        menuProps={{className: "max-h-20 dark:bg-d-secondary dark:border-d-secondary dark:text-gray-300 z-[9999] "}}
                        color={'green'}
                        label="Mission Plans"
                        size="lg"
                        onChange={async value => {
                            await request.post<IMissionRequirements>(`/api/vehicles/${vehicle?.id}/command`, {
                                command: "set_mission",
                                id: +value!
                            })
                                .then(response => {
                                    if (response.status === 202 && selectBox.error) {
                                        setSelectBox({...selectBox, error: false});
                                    } else if (response.status === 200) {
                                        setPlugin(plugins.get(+value!));
                                        setDialogData(response.data);
                                        setOpen(true);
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
                        placeholder={undefined}
                        disabled={collection.readiness?.level !== ReadyStatus.ON_MISSION || collection.mission?.mission_plugin_id === undefined || selectBox.error || collection.mission?.started}
                        color={'green'}
                        variant={'gradient'}
                        size={'sm'}
                        onClick={async () => {
                            if (!collection.mission?.started && collection.mission?.mission_plugin_id !== undefined) {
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
                        placeholder={undefined}
                        disabled={!collection.mission?.started}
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
                        placeholder={undefined}
                        activeStep={!collection.mission?.started ? 0 : (collection.mission?.current_step === 1
                            ? (collection.mission?.takeoff_alt !== undefined ? (collection.location?.alt! / collection.mission?.takeoff_alt!) : 0)
                            : (((collection.mission?.current_step! - 1) / (collection.mission?.total_steps! - 1)) + 1))}
                        lineClassName={"dark:bg-blue-gray-200"}
                        activeLineClassName={"dark:bg-blue-gray-800"}
                    >
                        <Step placeholder={undefined} className={'dark:bg-blue-gray-200 text-gray-900'}
                              activeClassName={'dark:ring-0 dark:!bg-blue-gray-800 !text-gray-300'}
                              completedClassName={'dark:ring-0 dark:!bg-blue-gray-800 !text-gray-300'}
                        >
                            <FontAwesomeIcon icon={faPlaneDeparture}/>
                        </Step>
                        <Step placeholder={undefined} className={'dark:bg-blue-gray-200 text-gray-900 relative'}
                              activeClassName={'dark:ring-0 dark:!bg-blue-gray-800 !text-gray-300'}
                              completedClassName={'dark:ring-0 dark:!bg-blue-gray-800 !text-gray-300'}
                        >
                            <FontAwesomeIcon icon={faGear}
                                             spin={collection.mission?.started && collection.mission?.current_step !== 1}
                                             className={'absolute top-[7px] left-[7px]'}/>
                            <FontAwesomeIcon icon={faGear}
                                             spin={collection.mission?.started && collection.mission?.current_step !== 1}
                                             spinReverse
                                             className={'absolute bottom-[7px] right-[7px]'} size={'sm'}/>
                        </Step>
                        <Step placeholder={undefined} className={'dark:bg-blue-gray-200 text-gray-900'}
                              activeClassName={'dark:ring-0 dark:!bg-blue-gray-800 !text-gray-300'}
                              completedClassName={'dark:ring-0 dark:!bg-blue-gray-800 !text-gray-300'}
                        >
                            <FontAwesomeIcon icon={faPlaneArrival}/>
                        </Step>
                    </Stepper>
                    <Typography placeholder={undefined} variant={'small'} {...!darkMode && {color: "blue-gray"}}
                                className="font-normal dark:text-gray-300 px-2">
                        {(collection.mission?.started && collection.mission?.step_info) ? collection.mission?.step_info : "Change mode to GUIDED and ARM vehicle to start Mission."} </Typography>
                </div>
            </div>
        </>
    )

}

function DialogWithForm({data: {requirements, setRequirements}, plugin, id, setSelectBox, state}: {
    data: {
        requirements?: IMissionRequirements,
        setRequirements: React.Dispatch<React.SetStateAction<IMissionRequirements | undefined>>
    },
    plugin?: IPlugin,
    id?: number,
    setSelectBox: React.Dispatch<React.SetStateAction<{ error: boolean }>>,
    state: { open: boolean, setOpen: (open: boolean) => void }
}) {
    const {darkMode} = useContext(darkModeContext);
    const request = useRequest();
    let size: "xxl" | "xl" | "lg" | "md" | "sm" | "xs" = "sm";
    let has_boolean: boolean = false, has_location: boolean = false;
    if (requirements) {
        has_location = Object.values(requirements).filter(value => value.type === "location_global_relative").length > 0;
        has_boolean = Object.values(requirements).filter(value => value.type === "boolean").length > 0;
        if (has_location && has_boolean) {
            size = "xl";
        } else if (has_location) {
            size = "lg";
        } else if (has_boolean) {
            size = "md";
        } else {
            size = "xs";
        }
    }
    const [submitStatus, setSubmitStatus] = useState({
        loading: false,
        active: false,
    })
    const [first, setFirst] = useState(true);
    useEffect(() => {
        if (state.open && sessionStorage.getItem(`requirements_${plugin!.id}`)) {
            setRequirements(JSON.parse(sessionStorage.getItem(`requirements_${plugin!.id}`)!) as IMissionRequirements);
        }
    }, [state.open]);
    useEffect(() => {
            if (first) {
                setFirst(false);
                return;
            }
            for (const [key, value] of Object.entries(requirements || {})) {
                if (value.required) {
                    if (typeof value.value === "object") {
                        if (!value.default && (value.value.lat === undefined || value.value.lon === undefined || value.value.alt === undefined)) {
                            return;
                        }
                    }
                    if (!value.default && (value.value === undefined || value.value === "")) {
                        if (value.type === "boolean") {
                            setRequirements(prev => ({...prev, [key]: {...value, value: false}}));
                        } else {
                            return;
                        }
                    }
                }
            }
            if (!submitStatus.loading) {
                setSubmitStatus({...submitStatus, active: true});
            }
        }

        ,
        [requirements]
    )
    ;
    const handleOpen = () => {
        setSubmitStatus({active: false, loading: false})
        setFirst(false);
        state.setOpen(!state.open);
    }
    const submitHandler = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        await request.post<IMissionRequirements>(`/api/vehicles/${id}/command`, {
            command: "set_mission",
            id: plugin?.id,
            data: requirements,
        })
            .then(response => {
                if (response.status === 202) {
                    setSelectBox({error: false});
                } else if (response.status === 200) {
                    console.log(response.data)
                }
            })
            .catch(error => {
                if (isAxiosError(error)) {
                    if (error.response?.status === 451) {
                        setSelectBox({error: true});
                    }
                }
            })
        sessionStorage.setItem(`requirements_${plugin!.id}`, JSON.stringify(requirements));
        setSubmitStatus({active: false, loading: true})
        setSubmitStatus({active: true, loading: false});
        setTimeout(handleOpen, 200);
    }
    return (
        <>
            <Dialog placeholder={undefined}
                    size={size}
                    open={state.open}
                    handler={handleOpen}
                    className="bg-transparent shadow-none"
            >
                <Card placeholder={undefined} className="mx-auto w-full dark:bg-d-secondary">
                    <CardHeader placeholder={undefined}
                                variant="gradient"
                                color={`${!darkMode ? "blue" : "blue-gray"}`}
                                className="mb-4 grid h-20 place-items-center "
                    >
                        <Typography placeholder={undefined} variant="h3" color="white">
                            {plugin?.information.name} Plugin Requirements
                        </Typography>
                    </CardHeader>
                    <form action="" onSubmit={submitHandler}>
                        <CardBody placeholder={undefined} className="flex gap-4">
                            <div className="flex-1 flex flex-col gap-4">
                                {requirements && Object.entries(requirements).map(([key, value]) => {
                                    switch (value!.type!) {
                                        case "gps_location":
                                        case "location_global_relative":
                                            return (
                                                <div key={key}>
                                                    <div className={"flex gap-2"}>
                                                        <Input crossOrigin={"form"}
                                                               color={`${darkMode ? "white" : "black"}`}
                                                               label={value.name + " Latitute"}
                                                               size="md"
                                                               {...value.required && !(value.value?.lat || value.default?.lat) && {
                                                                   icon: <FontAwesomeIcon icon={faCircleExclamation}
                                                                                          color={"red"}/>
                                                               }}
                                                               name={key + "_lat"}
                                                               autoComplete="off"
                                                               value={value.value?.lat || value.default?.lat || ""}
                                                               onChange={(event) => {
                                                                   if (typeof value.value !== "object") {
                                                                       value.value = {};
                                                                   }
                                                                   if (isNaN(+event.target.value)) {
                                                                       return;
                                                                   }
                                                                   value.value.lat = event.target.value;
                                                                   setRequirements(prev => ({
                                                                       ...prev,
                                                                       [key]: {...value, value: value.value}
                                                                   }));

                                                               }
                                                               }

                                                        />
                                                        <Input crossOrigin={"form"}
                                                               color={`${darkMode ? "white" : "black"}`}
                                                               label={value.name + " Longitude"}
                                                               size="md"
                                                               name={key + "_lon"}
                                                               {...value.required && !(value.value?.lon || value.default?.lon) && {
                                                                   icon: <FontAwesomeIcon icon={faCircleExclamation}
                                                                                          color={"red"}/>
                                                               }}
                                                               autoComplete="off"
                                                               value={value.value?.lon || value.default?.lon || ""}
                                                               onChange={(event) => {
                                                                   if (typeof value.value !== "object") {
                                                                       value.value = {};
                                                                   }
                                                                   if (isNaN(+event.target.value)) {
                                                                       return;
                                                                   }
                                                                   value.value.lon = event.target.value;
                                                                   setRequirements(prev => ({
                                                                       ...prev,
                                                                       [key]: {...value, value: value.value}
                                                                   }));
                                                               }
                                                               }

                                                        />
                                                        <Input crossOrigin={"form"}
                                                               color={`${darkMode ? "white" : "black"}`}
                                                               label={value.name + " Altitude"}
                                                               size="md"
                                                               {...value.required && !(value.value?.alt || value.default?.alt) && {
                                                                   icon: <FontAwesomeIcon icon={faCircleExclamation}
                                                                                          color={"red"}/>
                                                               }}
                                                               name={key + "_alt"}
                                                               autoComplete="off"
                                                               value={value.value?.alt || value.default?.alt || ""}
                                                               onChange={(event) => {
                                                                   if (typeof value.value !== "object") {
                                                                       value.value = {};
                                                                   }
                                                                   if (isNaN(+event.target.value)) {
                                                                       return;
                                                                   }
                                                                   value.value.alt = event.target.value;
                                                                   setRequirements(prev => ({
                                                                       ...prev,
                                                                       [key]: {...value, value: value.value}
                                                                   }));
                                                               }
                                                               }

                                                        />
                                                    </div>
                                                    <Typography placeholder={undefined}
                                                                className="text-xs ml-2 mt-1 flex items-center gap-1 font-normal text-gray-500"
                                                    >
                                                        {value.description}
                                                    </Typography>
                                                </div>
                                            );
                                        case "number":
                                        case "string":
                                            return (
                                                <div key={key}>
                                                    <Input crossOrigin={"form"}
                                                           color={`${darkMode ? "white" : "black"}`}
                                                           label={value.name}
                                                           size="lg"
                                                           {...value.required && !(value.value || value.default) && {
                                                               icon: <FontAwesomeIcon icon={faCircleExclamation}
                                                                                      color={"red"}/>
                                                           }}
                                                           name={key}
                                                           autoComplete="off"
                                                           value={value.value || value.default || ""}
                                                           onChange={(event) => {
                                                               if (value.type === "number" && isNaN(+event.target.value)) {
                                                                   return;
                                                               }
                                                               value.value = event.target.value;
                                                               setRequirements(prev => ({...prev, [key]: value}));
                                                           }
                                                           }

                                                    />
                                                    <Typography placeholder={undefined}
                                                                className="text-xs ml-2 mt-1 flex items-center gap-1 font-normal text-gray-500"
                                                    >
                                                        {value.description}
                                                    </Typography>
                                                </div>
                                            );
                                    }
                                    return (<></>);
                                })}
                            </div>
                            {has_boolean && (
                                <div>
                                    <List placeholder={undefined} className={'flex-1'}>
                                        {requirements && Object.entries(requirements).map(([key, value]) => {
                                            if (value.type === "boolean") {
                                                return (
                                                    <ListItem placeholder={undefined}
                                                              className="p-0 hover:bg-gray-300 focus:bg-gray-300 dark:hover:bg-blue-gray-300 dark:hover:text-white dark:focus:bg-blue-gray-300 dark:focus:text-white">
                                                        <label
                                                            htmlFor="vertical-list-react"
                                                            className="flex w-full cursor-pointer items-center px-3 py-2"
                                                        >
                                                            <ListItemPrefix placeholder={undefined} className="mr-3">
                                                                <Checkbox
                                                                    crossOrigin={`form`}
                                                                    id="vertical-list-react"
                                                                    ripple={false}
                                                                    className="hover:before:opacity-0"
                                                                    containerProps={{
                                                                        className: "p-0",
                                                                    }}
                                                                    checked={value.value || value.default}
                                                                    onChange={event => {
                                                                        setRequirements(prev => ({
                                                                            ...prev,
                                                                            [key]: {
                                                                                ...value,
                                                                                value: Boolean(event.target.checked)
                                                                            }
                                                                        }));
                                                                    }}
                                                                />
                                                            </ListItemPrefix>
                                                            <div>
                                                                <Typography placeholder={undefined}
                                                                            color={`${darkMode ? "white" : "blue-gray"}`}
                                                                            className="font-medium">
                                                                    {value.name}
                                                                </Typography>
                                                                <Typography placeholder={undefined} variant="small"
                                                                            color={`${darkMode ? "white" : "gray"}`}
                                                                            className="font-normal opacity-70">
                                                                    {value.description} </Typography>
                                                            </div>
                                                        </label>
                                                    </ListItem>
                                                );
                                            }
                                            return (<></>);
                                        })}
                                    </List>
                                </div>
                            )}
                        </CardBody>
                        <CardFooter placeholder={undefined} className="pt-0">
                            <Button placeholder={undefined} type="submit" {...!darkMode && {variant: "gradient"}}
                                    fullWidth
                                    className={`flex justify-center items-center gap-3 dark:bg-d-quaternary/70`}
                                    disabled={!submitStatus.active}> {!submitStatus.loading ? "Submit" : (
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
                        </CardFooter>
                    </form>
                </Card>
            </Dialog>
        </>
    );
}
