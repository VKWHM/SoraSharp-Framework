import {IVehicleInfo} from "../types/Serializers";
import React, {JSX, useContext, useEffect, useMemo, useState} from "react";
import {useNavigate} from "react-router-dom";
import {darkModeContext} from "./utils/Contexts";
import {
    Button,
    Card,
    CardBody,
    CardFooter,
    CardHeader,
    Checkbox,
    Chip,
    Dialog,
    DialogBody,
    IconButton,
    Input,
    List,
    ListItem,
    ListItemPrefix,
    Option,
    Radio,
    Select,
    Tab,
    Tabs,
    TabsHeader,
    Tooltip,
    Typography
} from "@material-tailwind/react";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faCirclePlus, faPenToSquare, faSatelliteDish, faTrashCan} from "@fortawesome/free-solid-svg-icons";
import {useRequest, useVehicles} from "./utils/Hooks";
import {AxiosResponse, isAxiosError} from "axios";

function Types({id = 0, icon = false, text = false, darkMode}: { id?: number, icon?: boolean, text?: boolean, darkMode: boolean }) {
    const typesName: { [index: number]: string } = {
        1: "Drone",
    }
    const typesIcon: { [index: number]: JSX.Element } = {
        1: (
            <svg className={`${darkMode ? "text-blue-gray-50" : "text-black"}`} width="17px" height="17px"
                 viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" >
                <rect width="48" height="48" fill="currentColor" fillOpacity="0.01" />
                <path d="M11 11L19 19M37 37L29 29" stroke="currentColor" strokeWidth="4" strokeLinecap="round"
                      strokeLinejoin="round" />
                <path d="M37 11L29 19M11 37L19 29" stroke="currentColor" strokeWidth="4" strokeLinecap="round"
                      strokeLinejoin="round" />
                <rect x="19" y="19" width="10" height="10" stroke="currentColor" strokeWidth="4" strokeLinecap="round"
                      strokeLinejoin="round" />
                <path
                    d="M37 18C38.3845 18 39.7379 17.5895 40.889 16.8203C42.0401 16.0511 42.9373 14.9579 43.4672 13.6788C43.997 12.3997 44.1356 10.9922 43.8655 9.63437C43.5954 8.2765 42.9287 7.02922 41.9498 6.05026C40.9708 5.07129 39.7235 4.4046 38.3656 4.13451C37.0078 3.86441 35.6003 4.00303 34.3212 4.53285C33.0421 5.06266 31.9489 5.95987 31.1797 7.11101C30.4105 8.26215 30 9.61553 30 11M37 30C38.3845 30 39.7379 30.4105 40.889 31.1797C42.0401 31.9489 42.9373 33.0421 43.4672 34.3212C43.997 35.6003 44.1356 37.0078 43.8655 38.3656C43.5954 39.7235 42.9287 40.9708 41.9498 41.9497C40.9708 42.9287 39.7235 43.5954 38.3656 43.8655C37.0078 44.1356 35.6003 43.997 34.3212 43.4672C33.0421 42.9373 31.9489 42.0401 31.1797 40.889C30.4105 39.7379 30 38.3845 30 37M11 18C9.61553 18 8.26216 17.5895 7.11101 16.8203C5.95987 16.0511 5.06266 14.9579 4.53285 13.6788C4.00303 12.3997 3.86441 10.9922 4.13451 9.63437C4.4046 8.2765 5.07129 7.02922 6.05026 6.05026C7.02922 5.07129 8.2765 4.4046 9.63437 4.13451C10.9922 3.86441 12.3997 4.00303 13.6788 4.53285C14.9579 5.06266 16.0511 5.95987 16.8203 7.11101C17.5895 8.26215 18 9.61553 18 11M11 30C9.61553 30 8.26216 30.4105 7.11101 31.1797C5.95987 31.9489 5.06266 33.0421 4.53285 34.3212C4.00303 35.6003 3.86441 37.0078 4.13451 38.3656C4.4046 39.7235 5.07129 40.9708 6.05026 41.9497C7.02922 42.9287 8.2765 43.5954 9.63437 43.8655C10.9922 44.1356 12.3997 43.997 13.6788 43.4672C14.9579 42.9373 16.0511 42.0401 16.8203 40.889C17.5895 39.7379 18 38.3845 18 37"
                    stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            </svg >
        ),
    } as const
    if (id === 0) {
        return icon && text
            ? Object.entries(typesName).map(([key, value], index) => (
                <React.Fragment key={index} >
                    {typesIcon[Number(key)]} <span className={`text-xs`} >{value}</span >
                </React.Fragment >
            ))
            : icon
            ? Object.values(typesIcon).map((value) => (value))
            : Object.values(typesName).map((value) => (value))
    }
    return icon && text
        ? (
            <React.Fragment>
                {typesIcon[id]} <span className={`text-xs`} >{typesName[id]}</span >
            </React.Fragment >
        )
        : icon
        ? (typesIcon[id])
        : (typesName[id])
}

export default function Vehicles() {
    const {darkMode} = useContext(darkModeContext);
    const [tab, setTab] = useState<string>("all");

    const [vehicles, setVehicles] = useVehicles();
    const navigation = useNavigate();
    const request = useRequest();
    const [vehicle, setVehicle] = useState<IVehicleInfo>({
        camera_endpoint: "",
        connection_baudrate: 0,
        connection_endpoint: "",
        id: 0,
        last_takeoff: "",
        name: "",
        type: 0,
        use_camera: false,
        use_servo: false,
        servo_pins: []
    })
    const [key, setKey] = useState(Math.random());
    const [formOpen, setFormOpen] = useState<boolean>(false);
    const [confirmOpen, setConfirmOpen] = useState<boolean>(false);
    const [loading, setLoading] = useState<number>(0);
    const connectToVehicle = async (vehicle: IVehicleInfo) => {
        setLoading(vehicle.id);
        try {
            const response = await request.post<{token: string}>(`/api/vehicles/${vehicle.id}/connection`);
            if (response.status === 204) {
                navigation(`/controll/${vehicle.id}`);
            }
        } catch (e) {
            console.log(e);
        }
        setLoading(0);
    }
    return (
        <Card
            className={`w-full row-span-4 dark:bg-d-secondary ${!vehicles && "opacity-60 cursor-progress"} shadow-[2px_2px_30px_#c9c9c9] dark:shadow-[2px_2px_30px_rgba(0,0,0,0.75)]`} >
            {vehicles && (
                <>
                    <DialogWithForm key={"dialog" + key.toString()} state={{open: formOpen, setOpen: setFormOpen}}
                                    vehiclesState={{vehicles, setVehicles}} vehicleState={{vehicle, setVehicle}} />
                    <ConfirmDialog key={"confirm" + key.toString()} state={{open: confirmOpen, setOpen: setConfirmOpen}}
                                    vehiclesState={{vehicles, setVehicles}}  vehicle={vehicle}/>
                </>
            )}
            <CardHeader floated={false} shadow={false} className={`dark:bg-d-secondary rounded-none overflow-visible`} >
                <div className={`mb-3 flex items-center justify-between gap-8`} >
                    <div >
                        <Typography variant="h5" {...!darkMode && {color: "blue-gray"}}
                                    className={`dark:text-d-quinary`} >
                            Vehicles list
                        </Typography >
                        <Typography variant="small" {...!darkMode && {color: "gray"}}
                                    className="mt-1 font-normal dark:text-gray-400" >
                            See settings for vehicles
                        </Typography >
                    </div >
                    <div className={`flex gap-2 items-center flex-wrap justify-end`}>
                        <Tabs value="all" className="w-full md:w-max">
                            <TabsHeader
                                className="bg-gray-300 dark:bg-blue-gray-900 p-0"
                                indicatorProps={{
                                    className:
                                        "dark:bg-d-quaternary bg-blue-gray-100",
                                }}
                            >
                                {[
                                    {label: "All", value: "all"},
                                    {label: "Servo", value: "servo"},
                                    {label: "Camera", value: "camera"},
                                    {label: "None", value: "none"},
                                ].map(({label, value}) => (
                                    <Tab key={value} value={value} id={value} className={'dark:text-gray-200'}
                                         onClick={(event) => setTab(event.currentTarget.id)}>
                                        &nbsp;&nbsp;{label}&nbsp;&nbsp;
                                    </Tab>
                                ))}
                            </TabsHeader>
                        </Tabs>
                        <div>
                            <Button
                                onClick={() => {
                                    setKey(prev => ++prev)
                                    setVehicle({
                                        camera_endpoint: "",
                                        connection_baudrate: 0,
                                        connection_endpoint: "",
                                        id: 0,
                                        last_takeoff: "",
                                        name: "",
                                        type: 0,
                                        use_camera: false,
                                        use_servo: false,
                                        servo_pins: [],
                                    });
                                    setFormOpen(true);
                                }}
                                className="flex items-center gap-3 dark:bg-d-quaternary/70" size="sm">
                                <FontAwesomeIcon className="h-4 w-4" icon={faCirclePlus}/> <span
                                className={`text-xs`}>Add vehicle</span>
                            </Button>
                        </div>
                    </div>
                </div >
            </CardHeader >
            <CardBody className={`overflow-scroll px-0 max-h-[300px] rounded-b-2xl`} >
                <table className="w-full min-w-max table-auto text-center" >
                    <thead >
                    <tr >
                        {["Vehicle Name", "Connection Endpoint", "Extensions", "Last Takeoff", ""].map((head) => (
                            <th
                                key={head}
                                className="border-y dark:border-blue-gray-700 border-blue-gray-100 bg-gray-200 p-3 dark:bg-blue-gray-900"
                            >
                                <Typography
                                    variant="small"
                                    {...!darkMode && {color: "blue-gray"}}
                                    className="font-normal leading-none opacity-70 dark:text-white"
                                >
                                    {head}
                                </Typography >
                            </th >
                        ))}
                    </tr >
                    </thead >

                    <tbody >
                    {useMemo(() => {
                        if (!vehicles) return;
                        return vehicles
                            .filter(vehicle => tab === "all" ? true : tab === "none" ? !vehicle.use_servo && !vehicle.use_camera : tab === "servo" ? vehicle.use_servo : vehicle.use_camera)
                            .map(
                            (vehicle, index) => {
                                const {
                                    id,
                                    name,
                                    type,
                                    connection_baudrate,
                                    connection_endpoint,
                                    use_camera,
                                    use_servo,
                                    last_takeoff
                                } = vehicle;
                                const date = last_takeoff !== null ? new Date(last_takeoff) : false;
                                const classes = "p-4";
                                return (
                                    <tr key={index} className={`even:bg-gray-200 dark:even:bg-blue-gray-900`} >
                                        <td className={classes} >
                                            <div className="flex items-center gap-3 justify-center" >
                                                <div className="flex flex-col" >
                                                    <Typography
                                                        variant="small"
                                                        {...!darkMode && {color: "blue-gray"}}
                                                        className="font-normal dark:text-white" >
                                                        {name}
                                                    </Typography >
                                                    <Typography
                                                        variant="small"
                                                        {...!darkMode && {color: "blue-gray"}}
                                                        className="font-normal opacity-70 dark:text-white flex flex-wrap justify-center gap-1"
                                                    >
                                                        {Types({id: type, icon: true, text: false, darkMode})}
                                                    </Typography >
                                                </div >
                                            </div >
                                        </td >
                                        <td className={classes} >
                                            <div className="flex items-center gap-3 justify-center" >
                                                <div className="flex flex-col" >
                                                    <Typography
                                                        variant="small"
                                                        {...!darkMode && {color: "blue-gray"}}
                                                        className="font-normal dark:text-white" >
                                                        {connection_endpoint}
                                                    </Typography >
                                                    <Typography
                                                        variant="small"
                                                        {...!darkMode && {color: "blue-gray"}}
                                                        className="font-normal opacity-70 dark:text-white"
                                                    >
                                                        {connection_baudrate}
                                                    </Typography >
                                                </div >
                                            </div >
                                        </td >
                                        <td className={classes} >
                                            <div className="w-max flex gap-3 mx-auto" >
                                                {use_camera && (
                                                    <Chip
                                                        {...darkMode ? {variant: "filled"} : {variant: "ghost"}}
                                                        size="sm"
                                                        value={'Camera'}
                                                        color="deep-purple"
                                                    />
                                                )}
                                                {use_servo && (
                                                    <Chip
                                                        {...darkMode ? {variant: "filled"} : {variant: "ghost"}}
                                                        size="sm"
                                                        value={'Servo'}
                                                        color="indigo"
                                                    />
                                                )}
                                                {!(use_camera || use_servo) && (
                                                    <Chip
                                                        {...darkMode ? {variant: "filled"} : {variant: "ghost"}}
                                                        size="sm"
                                                        value="No Extensions"
                                                        color="red"
                                                    />
                                                )}
                                            </div >
                                        </td >
                                        <td className={classes} >
                                            <Typography
                                                variant="small"
                                                {...!darkMode && {color: "blue-gray"}}
                                                className="font-normal dark:text-white" >
                                                {date ? date.toLocaleString('en-US', {timeZone: 'Europe/Istanbul'}) : "No Takeoff"}
                                            </Typography >
                                        </td >
                                        <td className={`${classes} flex gap-2 justify-end`} >
                                            <Tooltip content={`Connect to ${vehicle.name}`}>
                                                <IconButton onClick={() => connectToVehicle(vehicle)}
                                                            disabled={loading !== 0}
                                                            className={`shadow dark:bg-d-quaternary/70`}
                                                            size={"sm"} {...!darkMode && {variant: "text"}}>
                                                    {loading === id ? (
                                                        <svg className="animate-spin w-[14px] text-gray-800 dark:text-gray-400"
                                                             xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor"
                                                                    strokeWidth="4"></circle>
                                                            <path className="opacity-75" fill="currentColor"
                                                                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                        </svg>
                                                    ) : (<FontAwesomeIcon className={`text-gray-800 dark:text-gray-400`} icon={faSatelliteDish} />)
                                                    }
                                                </IconButton>
                                            </Tooltip>
                                            <Tooltip content={`Edit ${name}`} >
                                                <IconButton
                                                    disabled={loading === id}
                                                    onClick={() => {
                                                    setKey(prev => prev + 1);
                                                    setVehicle(vehicle);
                                                    setFormOpen(true);
                                                }}
                                                            className={`shadow dark:bg-d-quaternary/70`}
                                                            size={"sm"} {...!darkMode && {variant: "text"}}>
                                                    <FontAwesomeIcon
                                                        className={`text-gray-800 dark:text-gray-400`}
                                                        icon={faPenToSquare} />
                                                </IconButton >
                                            </Tooltip >
                                            <Tooltip content={`Delete ${name}`} >
                                                <IconButton
                                                    disabled={loading === id}
                                                    onClick={() => {
                                                    setVehicle(vehicle);
                                                    setConfirmOpen(true);
                                                }}
                                                            className={`shadow dark:bg-d-quaternary/70`}
                                                            size={"sm"} {...!darkMode && {variant: "text"}}>
                                                    <FontAwesomeIcon
                                                        className={`text-gray-800 font-semibold dark:text-gray-400`}
                                                        icon={faTrashCan} />
                                                </IconButton >
                                            </Tooltip >
                                        </td >
                                    </tr >
                                )
                                    ;
                            },
                        )
                    }, [vehicles, darkMode, loading, tab])}
                    </tbody >
                </table >
            </CardBody >
        </Card >
    );
}

type DialogProps = {
    vehicleState: {
        vehicle: (IVehicleInfo & { servo?: string }),
        setVehicle: React.Dispatch<React.SetStateAction<IVehicleInfo & { servo?: string }>>,
    }
    vehiclesState: {
        vehicles: IVehicleInfo[],
        setVehicles: React.Dispatch<React.SetStateAction<IVehicleInfo[] | undefined>>,
    }
    state: {
        open: boolean,
        setOpen: React.Dispatch<React.SetStateAction<boolean>>,
    },
}

export function DialogWithForm({
                                   vehicleState: {vehicle, setVehicle},
                                   state: {open, setOpen},
                                   vehiclesState: {vehicles, setVehicles},
                               }: DialogProps) {
    const {darkMode} = useContext(darkModeContext);
    const request = useRequest();
    const [submitStatus, setSubmitStatus] = useState({
        loading: false,
        active: false,
    })
    type Error = {
        name: string | undefined;
        connection_endpoint: string | undefined;
        connection_baudrate: string | undefined;
        camera_endpoint: string | undefined;
        servo_pins: string | undefined;
    }
    const [error, setError] = useState<Error>({
        connection_baudrate: undefined,
        camera_endpoint: undefined,
        connection_endpoint: undefined,
        name: undefined,
        servo_pins: undefined
    });
    const [first, setFirst] = useState(true);
    useEffect(() => {
        if (first) {
            if (vehicle.use_servo) {
                setVehicle({...vehicle, servo: vehicle.servo_pins.join(",")})
            }
            setFirst(false);
            return;
        }
        for (const msg of Object.values(error)) {
            if (msg) {
                setSubmitStatus({...submitStatus, active: false});
                return;
            }
        }
        if (!vehicle.name || !vehicle.connection_endpoint || !vehicle.connection_baudrate) {
            setSubmitStatus({...submitStatus, active: false});
            return;
        }
        if (!submitStatus.loading) {
            setSubmitStatus({...submitStatus, active: true});
        }
    }, [vehicle]);
    const handleOpen = () => setOpen(!open);
    const submitHandler = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if ((vehicle.use_camera && !vehicle.camera_endpoint)) {
            setError({...error, camera_endpoint: " "})
            setSubmitStatus({...submitStatus, active: false});
            return;

        } else if (vehicle.use_servo) {
            if (!vehicle.servo) {
                setError({...error, servo_pins: " "})
                setSubmitStatus({...submitStatus, active: false});
                return;
            } else {
                vehicle.servo_pins = vehicle.servo.trim().length !== 1 ? vehicle.servo.split(",").map(pin => Number(pin.trim())) : [Number(vehicle.servo.trim())];
            }
        }
        setSubmitStatus({active: false, loading: true})
        try {
            let response: AxiosResponse<IVehicleInfo>;
            if (vehicle.id === 0) { // new vehicle
                response = await request.post(`/api/vehicles`, vehicle);
            } else {
                response = await request.put(`/api/vehicles/${vehicle.id}`, vehicle);
            }
            if (response.status === 200) {
                setVehicles([...vehicles.map(v => {
                    if (v.id === response.data.id) {
                        return response.data;
                    }
                    return v;
                })]);
            } else if (response.status === 201) {
                vehicles.push(response.data);
                setVehicles([...vehicles]);
            }
            setSubmitStatus({active: true, loading: false});
            setTimeout(handleOpen, 200);
        } catch (e) {
            if (isAxiosError(e) && e.response) {
                if (e.response.status === 400) {
                    for (const key of Object.keys(e.response.data)) {
                        // @ts-ignore
                        error[key] = e.response.data[key][0];
                    }
                    setError({...error});
                    setSubmitStatus({active: false, loading: false});
                    return;
                }
            }
            setSubmitStatus({active: true, loading: false});
            return;
        }
    }
    // @ts-ignore
    return (
        <>
            <Dialog
                size="lg"
                open={open}
                handler={handleOpen}
                className="bg-transparent shadow-none"
            >
                <Card className="mx-auto w-full dark:bg-d-secondary" >
                    <CardHeader
                        variant="gradient"
                        color={`${!darkMode ? "blue" : "blue-gray"}`}
                        className="mb-4 grid h-20 place-items-center "
                    >
                        <Typography variant="h3" color="white" >
                            {vehicle.id !== 0 ? `Edit Vehicle` : `Create Vehicle`}
                        </Typography >
                    </CardHeader >
                    <form action="" onSubmit={submitHandler} >
                        <CardBody className="flex gap-4" >
                            <div className="flex-1 flex flex-col gap-4" >
                                <div >
                                    <Input crossOrigin={"form"}
                                           color={`${darkMode ? "white" : "black"}`}
                                           label="Name"
                                           size="lg"
                                           autoComplete="off"
                                           value={vehicle.name}
                                           error={error.name !== undefined && error.name.length !== 0}
                                           onChange={(event) => {
                                               setVehicle({...vehicle, name: event.target.value})
                                               if (!/^[a-zA-Z0-9@.+\-_ ]+$/.test(event.target.value)) {
                                                   setError({
                                                       ...error,
                                                       name: "Required. 150 characters or fewer. Lowercase a-z, uppercase A-Z, numbers, and @/./+/-/_/space characters",
                                                   })
                                               } else if (error.name?.length !== 0) {
                                                   setError({
                                                       ...error,
                                                       name: "",
                                                   })
                                               }
                                           }
                                           }

                                    />
                                    {error.name !== undefined && error.name.length !== 0 && (
                                        <Typography
                                            className="text-xs ml-2 mt-2 flex items-center gap-1 font-normal text-red-400"
                                        >
                                            {error.name}
                                        </Typography >
                                    )}
                                </div >
                                <div >
                                    <Input crossOrigin={"form"}
                                           color={`${darkMode ? "white" : "black"}`}
                                           label="Connection Endpoint"
                                           size="lg"
                                           autoComplete="off"
                                           value={vehicle.connection_endpoint}
                                           error={error.connection_endpoint !== undefined && error.connection_endpoint.length !== 0}
                                           onChange={(event) => {
                                               setVehicle({...vehicle, connection_endpoint: event.target.value})
                                               if (!/^(?:(?:[0-9]{1,3}\.){3}[0-9]{1,3}:[0-9]+|\/dev\/\w+|COM\d+)$/.test(event.target.value)) {
                                                   setError({
                                                       ...error,
                                                       connection_endpoint: "Required. such as an IP address and port (e.g., 192.168.1.25:14550), a Linux serial port (e.g., /dev/ttyUSB0), or a Windows serial port (e.g., COM10).",
                                                   })
                                               } else if (error.connection_endpoint?.length !== 0) {
                                                   setError({
                                                       ...error,
                                                       connection_endpoint: "",
                                                   })
                                               }
                                           }
                                           }
                                        //
                                    />
                                    {error.connection_endpoint !== undefined && error.connection_endpoint.length !== 0 && (
                                        <Typography
                                            className="text-xs ml-2 mt-2 flex items-center gap-1 font-normal text-red-400"
                                        >
                                            {error.connection_endpoint}
                                        </Typography >
                                    )}
                                </div >
                                <div >
                                    <Select
                                        className={'dark:text-gray-300'}
                                        menuProps={{className: "max-h-56 dark:bg-d-secondary dark:border-d-secondary"}}
                                        label="Connection Baudrate"
                                        size="lg"
                                        error={error.connection_baudrate !== undefined && error.connection_baudrate.length !== 0}
                                        {...vehicle.connection_baudrate && {value: vehicle.connection_baudrate.toString()}}
                                        onChange={(value) => {
                                            setVehicle({...vehicle, connection_baudrate: Number(value)})
                                        }}
                                    >
                                        {[4800, 9600, 19200, 38400, 57600, 100000, 111100, 115200, 230400, 256000, 460000, 500000, 921600, 1500000].map(baudrate => (
                                            <Option className={"hover:bg-gray-300 focus:bg-gray-300 dark:hover:bg-blue-gray-300 dark:hover:text-white dark:focus:bg-blue-gray-300 dark:focus:text-white"} key={baudrate} value={baudrate.toString()} >{baudrate}</Option >
                                        ))}
                                    </Select >
                                </div >
                                <div >
                                    <Input
                                        disabled={!vehicle.use_camera}
                                        crossOrigin={"form"}
                                        color={`${darkMode ? "white" : "black"}`}
                                        className={`${!vehicle.use_camera && "dark:bg-blue-gray-700/60 dark:text-white"}`}
                                        label="Camera Endpoint"
                                        size="lg"
                                        autoComplete="off"
                                        value={`${vehicle.use_camera ? vehicle.camera_endpoint : ""}`}
                                        error={error.camera_endpoint !== undefined && error.camera_endpoint.length !== 0}
                                        onChange={(event) => {
                                            setVehicle({...vehicle, camera_endpoint: event.target.value})
                                            if (!/^(?:(?:https?|ftp|rtsp|udp):\/\/)?\b(?:\d{1,3}\.){3}\d{1,3}\b/.test(event.target.value)) {
                                                setError({
                                                    ...error,
                                                    camera_endpoint: "Enter a valid camera endpoint: IP address (e.g., 192.168.1.100) or URL with an optional protocol (e.g., rtsp://, https://).",
                                                })
                                            } else if (error.camera_endpoint?.length !== 0) {
                                                setError({
                                                    ...error,
                                                    camera_endpoint: "",
                                                })
                                            }
                                        }
                                        }
                                    />
                                    {error.camera_endpoint !== undefined && error.camera_endpoint.length !== 0 && (
                                        <Typography
                                            className="text-xs ml-2 mt-2 flex items-center gap-1 font-normal text-red-400"
                                        >
                                            {error.camera_endpoint}
                                        </Typography >
                                    )}
                                </div >
                                <div >
                                    <Input crossOrigin={"form"}
                                           disabled={!vehicle.use_servo}
                                           color={`${darkMode ? "white" : "black"}`}
                                           label="Servo Pins"
                                           size="lg"
                                           autoComplete="off"
                                           value={vehicle.servo}
                                           className={`${!vehicle.use_servo && "dark:bg-blue-gray-700/60 dark:text-white"}`}
                                           error={error.servo_pins !== undefined && error.servo_pins.length !== 0}
                                           onChange={(event) => {
                                               setVehicle({...vehicle, servo: event.target.value})
                                               if (!/^\d+(,\s*\d+)*$/.test(event.target.value)) {
                                                   setError({
                                                       ...error,
                                                       servo_pins: "Invalid servo pins format. Accepted formats include a list of one or more servo pins separated by commas (e.g., 0, 3, 5).",
                                                   })
                                                   return;
                                               } else if (error.servo_pins?.length !== 0) {
                                                   setError({
                                                       ...error,
                                                       servo_pins: "",
                                                   })
                                               }
                                           }
                                           }
                                        //
                                    />
                                    {error.servo_pins !== undefined && error.servo_pins.length !== 0 && (
                                        <Typography
                                            className="text-xs ml-2 mt-2 flex items-center gap-1 font-normal text-red-400"
                                        >
                                            {error.servo_pins}
                                        </Typography >
                                    )}
                                </div >
                            </div >
                            <List className={'flex-1'} >
                                <ListItem
                                    className="p-0 hover:bg-gray-300 focus:bg-gray-300 dark:hover:bg-blue-gray-300 dark:hover:text-white dark:focus:bg-blue-gray-300 dark:focus:text-white" >
                                    <label
                                        htmlFor="vertical-list-react"
                                        className="flex w-full cursor-pointer items-center px-3 py-2"
                                    >
                                        <ListItemPrefix className="mr-3" >
                                            <Checkbox
                                                defaultChecked={vehicle.use_camera}
                                                crossOrigin={`form`}
                                                id="vertical-list-react"
                                                ripple={false}
                                                className="hover:before:opacity-0"
                                                containerProps={{
                                                    className: "p-0",
                                                }}
                                                onChange={event => {
                                                    const v = {...vehicle, use_camera: Boolean(event.target.checked)}
                                                    if (!v.use_camera) {
                                                        v.camera_endpoint = "";
                                                        error.camera_endpoint = "";
                                                    }
                                                    setVehicle(v);
                                                }}
                                            />
                                        </ListItemPrefix >
                                        <div >
                                            <Typography color={`${darkMode ? "white" : "blue-gray"}`}
                                                        className="font-medium" >
                                                Camera
                                            </Typography >
                                            <Typography variant="small" color={`${darkMode ? "white" : "gray"}`}
                                                        className="font-normal opacity-70" >
                                                Vehicle will use camera.
                                            </Typography >
                                        </div >
                                    </label >
                                </ListItem >
                                <ListItem
                                    className="p-0 hover:bg-gray-300 focus:bg-gray-300 dark:hover:bg-blue-gray-300 dark:hover:text-white dark:focus:bg-blue-gray-300 dark:focus:text-white" >
                                    <label
                                        htmlFor="vertical-list-svelte"
                                        className="flex w-full cursor-pointer items-center px-3 py-2"
                                    >
                                        <ListItemPrefix className="mr-3" >
                                            <Checkbox
                                                defaultChecked={vehicle.use_servo}
                                                crossOrigin={`form`}
                                                id="vertical-list-svelte"
                                                ripple={false}
                                                className="hover:before:opacity-0"
                                                containerProps={{
                                                    className: "p-0",
                                                }}
                                                onChange={event => {
                                                    const v = {...vehicle, use_servo: Boolean(event.target.checked)}
                                                    if (!v.use_servo) {
                                                        v.servo = "";
                                                        error.servo_pins = "";
                                                    }
                                                    setVehicle(v)
                                                }}
                                            />
                                        </ListItemPrefix >
                                        <div >
                                            <Typography color={`${darkMode ? "white" : "blue-gray"}`}
                                                        className="font-medium" >
                                                Servo
                                            </Typography >
                                            <Typography variant="small" color={`${darkMode ? "white" : "gray"}`}
                                                        className="font-normal opacity-70" >
                                                Vehicle will use servo.
                                            </Typography >
                                        </div >
                                    </label >
                                </ListItem >
                                <List className="grid grid-cols-2" >
                                    {(Types({icon: false, text: true, darkMode}) as string[]).map((type: string , index: number) => (
                                        <ListItem key={index} className="p-0 auto-cols-fr">
                                            <label
                                                htmlFor={`horizontal-list-${index}`}
                                                className="flex w-full cursor-pointer items-center px-3 py-2"
                                            >
                                                <ListItemPrefix className="mr-3">
                                                    <Radio
                                                        // defaultChecked={(vehicle.type === (index + 1))}
                                                        defaultChecked={true}
                                                        crossOrigin={`form`}
                                                        name="horizontal-list"
                                                        id={`horizontal-list-${index}`}
                                                        ripple={false}
                                                        className="hover:before:opacity-0"
                                                        containerProps={{
                                                            className: "p-0",
                                                        }}
                                                        value={index + 1}
                                                        onChange={event => {
                                                            setVehicle({...vehicle, type: Number(event.target.value)})
                                                        }}
                                                    />
                                                </ListItemPrefix>
                                                <Typography color={`${darkMode ? "white" : "blue-gray"}`}
                                                            className="font-medium">
                                                    {type}
                                                </Typography>
                                            </label>
                                        </ListItem>
                                    ))}
                                </List >
                            </List >
                        </CardBody >
                        <CardFooter className="pt-0" >
                            <Button type="submit" {...!darkMode && {variant: "gradient"}} fullWidth
                                    className={`flex justify-center items-center gap-3 dark:bg-d-quaternary/70`}
                                    disabled={!submitStatus.active} > {!submitStatus.loading ? "Submit" : (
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
                    </form >
                </Card >
            </Dialog >
        </>
    );
}

type ConfirmProps = {
    vehicle: IVehicleInfo | undefined,
    vehiclesState:
        {
            vehicles: IVehicleInfo[],
            setVehicles: React.Dispatch<React.SetStateAction<IVehicleInfo[] | undefined>>,
        }
    state: {
        open: boolean,
        setOpen
            :
            React.Dispatch<React.SetStateAction<boolean>>,
    },
}

function ConfirmDialog({vehicle, vehiclesState: {vehicles, setVehicles}, state: {open, setOpen}}: ConfirmProps) {
    const {darkMode} = useContext(darkModeContext);
    const [loading, setLoading] = useState<boolean>(false);
    const handleOpen = () => setOpen(!open)
    const request = useRequest();
    const handleClick = async () => {
        setLoading(true);
        await request.delete(`/api/vehicles/${vehicle?.id}`).then((response) => {
            if (response.status === 204) {
                setVehicles([...vehicles.filter(v => v.id !== vehicle?.id)]);
            }
        });
        setLoading(false);
        handleOpen();
    }
    return (
        <Dialog
            size="sm"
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
                        Vehicle Deletion Confirm
                    </Typography >
                </CardHeader >
                <DialogBody divider className={'text-center dark:border-blue-gray-600 dark:text-white'} >
                    Are you sure you want to delete vehicle {vehicle?.name} ?
                </DialogBody >
                <CardFooter className="pt-3" >
                    <Button onClick={handleClick} {...!darkMode && {variant: "gradient"}} fullWidth
                            className={`flex justify-center items-center gap-3 dark:bg-d-quaternary/70`}
                            disabled={loading}> {!loading ? "Delete" : (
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
}