import {IUser, IVehicle} from "../types/Serializers";
import React, {useContext, useEffect, useMemo, useState, JSX} from "react";
import {darkModeContext} from "./DarkModeToggle";
import {
    Button,
    Card,
    CardBody, CardFooter,
    CardHeader, Checkbox,
    Chip,
    Dialog, DialogBody,
    IconButton, Input, List, ListItem, ListItemPrefix, Select, Option,
    Tooltip,
    Typography
} from "@material-tailwind/react";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faPenToSquare, faTrashCan, faUserPlus} from "@fortawesome/free-solid-svg-icons";
import {useRequest, useVehicles} from "./Hooks";

export default function Vehicles() {
    const [vehicles, setVehicles] = useVehicles();
    const {darkMode} = useContext(darkModeContext);
    const types: {[index: number]: JSX.Element} = {
        1: (
            <svg className={`${darkMode ? "text-blue-gray-50" : "text-black"}`} width="17px" height="17px" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect width="48" height="48" fill="currentColor" fill-opacity="0.01"/>
                <path d="M11 11L19 19M37 37L29 29" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M37 11L29 19M11 37L19 29" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
                <rect x="19" y="19" width="10" height="10" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M37 18C38.3845 18 39.7379 17.5895 40.889 16.8203C42.0401 16.0511 42.9373 14.9579 43.4672 13.6788C43.997 12.3997 44.1356 10.9922 43.8655 9.63437C43.5954 8.2765 42.9287 7.02922 41.9498 6.05026C40.9708 5.07129 39.7235 4.4046 38.3656 4.13451C37.0078 3.86441 35.6003 4.00303 34.3212 4.53285C33.0421 5.06266 31.9489 5.95987 31.1797 7.11101C30.4105 8.26215 30 9.61553 30 11M37 30C38.3845 30 39.7379 30.4105 40.889 31.1797C42.0401 31.9489 42.9373 33.0421 43.4672 34.3212C43.997 35.6003 44.1356 37.0078 43.8655 38.3656C43.5954 39.7235 42.9287 40.9708 41.9498 41.9497C40.9708 42.9287 39.7235 43.5954 38.3656 43.8655C37.0078 44.1356 35.6003 43.997 34.3212 43.4672C33.0421 42.9373 31.9489 42.0401 31.1797 40.889C30.4105 39.7379 30 38.3845 30 37M11 18C9.61553 18 8.26216 17.5895 7.11101 16.8203C5.95987 16.0511 5.06266 14.9579 4.53285 13.6788C4.00303 12.3997 3.86441 10.9922 4.13451 9.63437C4.4046 8.2765 5.07129 7.02922 6.05026 6.05026C7.02922 5.07129 8.2765 4.4046 9.63437 4.13451C10.9922 3.86441 12.3997 4.00303 13.6788 4.53285C14.9579 5.06266 16.0511 5.95987 16.8203 7.11101C17.5895 8.26215 18 9.61553 18 11M11 30C9.61553 30 8.26216 30.4105 7.11101 31.1797C5.95987 31.9489 5.06266 33.0421 4.53285 34.3212C4.00303 35.6003 3.86441 37.0078 4.13451 38.3656C4.4046 39.7235 5.07129 40.9708 6.05026 41.9497C7.02922 42.9287 8.2765 43.5954 9.63437 43.8655C10.9922 44.1356 12.3997 43.997 13.6788 43.4672C14.9579 42.9373 16.0511 42.0401 16.8203 40.889C17.5895 39.7379 18 38.3845 18 37" stroke="currentColor" strokeWidth="4" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
        ),
    }

    const [vehicle, setVehicle] = useState<IVehicle>({
        camera_endpoint: "",
        connection_baudrate: 0,
        connection_endpoint: "",
        id: 0,
        last_takeoff: "",
        name: "",
        type: 0,
        use_camera: false,
        use_servo: [],
    })
    const [key, setKey] = useState(0);
    const [formOpen, setFormOpen] = useState<boolean>(false);
    const [confirmOpen, setConfirmOpen] = useState<boolean>(false);
    return (
        <Card
            className={`w-full row-span-4 dark:bg-d-secondary ${!vehicles && "opacity-60 cursor-progress"} shadow-[2px_2px_30px_#c9c9c9] dark:shadow-[2px_2px_30px_rgba(0,0,0,0.75)]`} >
            {vehicles && (
                <>
                    <DialogWithForm key={key} state={{open:true, setOpen:setFormOpen}} vehiclesState={{vehicles, setVehicles}} vehicleState={{vehicle, setVehicle}} />
                    {/*<ConfirmDialog user={user} usersState={{users, setUsers}}*/}
                    {/*               state={{open: confirmOpen, setOpen: setConfirmOpen}}/>*/}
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
                    <div >
                        <Button
                            // onClick={() => {
                            //     setKey(prev => ++prev)
                            //     setUser({
                            //         id: 0,
                            //         username: "",
                            //         name: "",
                            //         is_active: true,
                            //         is_superuser: false,
                            //         last_login: "",
                            //     });
                            //     setFormOpen(true);
                            // }}
                            className="flex items-center gap-3 dark:bg-d-quaternary/70" size="sm" >
                            <FontAwesomeIcon className="h-4 w-4" icon={faUserPlus} /> <span
                            className={`text-xs`} >Add vehicle</span >
                        </Button >
                    </div >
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
                        return vehicles.map(
                            (vehicle, index) => {
                                const {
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
                                                        className="font-normal opacity-70 dark:text-white flex justify-center"
                                                    >
                                                        {types[type]}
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
                                                {use_servo.length !== 0 && (
                                                    <Chip
                                                        {...darkMode ? {variant: "filled"} : {variant: "ghost"}}
                                                        size="sm"
                                                        value={'Servo'}
                                                        color="indigo"
                                                    />
                                                )}
                                                {!(use_camera || use_servo.length) && (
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
                                            <Tooltip content={`Edit ${name}`} >
                                                <IconButton onClick={() => {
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
                                                <IconButton onClick={() => {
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
                    }, [vehicles, darkMode])}
                    </tbody >
                </table >
            </CardBody >
        </Card >
    );
}

type DialogProps = {
    vehicleState: {
        vehicle: (IVehicle & { has_servo?: boolean }),
        setVehicle: React.Dispatch<React.SetStateAction<IVehicle>>,
    }
    vehiclesState: {
        vehicles: IVehicle[],
        setVehicles: React.Dispatch<React.SetStateAction<IVehicle[] | undefined>>,
    }
    state: {
        open: boolean,
        setOpen: React.Dispatch<React.SetStateAction<boolean>>,
    },
}

export function DialogWithForm({vehicleState: {vehicle, setVehicle}, state: {open, setOpen}, vehiclesState}: DialogProps) {
    const {darkMode} = useContext(darkModeContext);
    const request = useRequest();
    const [submitStatus, setSubmitStatus] = useState({
        loading: false,
        active: false,
    })
    // type Error = {
    //     password: string | undefined;
    //     password2: string | undefined;
    //     nick_name: string | undefined;
    //     username: string | undefined
    // }
    // const [error, setError] = useState<Error>({
    //     username: "",
    //     password: "",
    //     password2: "",
    //     nick_name: "",
    // });
    const [first, setFirst] = useState(true);
    useEffect(() => {
        if (first) {
            setFirst(false);
            return;
        }
        // if ((!user.username || !user.name) || ((user.id === 0 || user.password) && !user.password2)) {
        //     setSubmitStatus({...submitStatus, active: false});
        //     return;
        // }
        // for (const msg of Object.values(error)) {
        //     if (msg) {
        //         setSubmitStatus({...submitStatus, active: false});
        //         return;
        //     }
        // }
        // if (!submitStatus.loading) {
        //     setSubmitStatus({...submitStatus, active: true});
        // }
    }, [vehicle]);
    const handleOpen = () => setOpen(!open);
    const submitHandler = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        // setSubmitStatus({active: false, loading: true})
        // user.nick_name = user.name;
        // try {
        //     let response: AxiosResponse<IUser>;
        //     if (user.id === 0) { // new user
        //         response = await request.post(`/api/users`, user);
        //     } else {
        //         response = await request.put(`/api/users/${user.id}`, user);
        //     }
        //     if (response.status === 200) {
        //         setUsers([...users.map(u => {
        //             if (u.id === response.data.id) {
        //                 return response.data;
        //             }
        //             return u;
        //         })]);
        //     } else if (response.status === 201) {
        //         users.push(response.data);
        //         setUsers([...users]);
        //     }
        //     setSubmitStatus({active: true, loading: false});
        //     setTimeout(handleOpen, 200);
        // } catch (e) {
        //     if (isAxiosError(e) && e.response) {
        //         if (e.response.status === 400) {
        //             for (const key of Object.keys(e.response.data)) {
        //                 // @ts-ignore
        //                 error[key] = e.response.data[key][0];
        //             }
        //             setError({...error});
        //             setSubmitStatus({active: false, loading: false});
        //             return;
        //         }
        //     }
        // }
    }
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
                                           // error={error.username !== undefined && error.username.length !== 0}
                                           // onChange={(event) => {
                                           //     setUser({...user, username: event.target.value})
                                           //     if (!/^[\w.@+\-]+$/.test(event.target.value)) {
                                           //         setError({
                                           //             ...error,
                                           //             username: "Required. 150 characters or fewer. Letters, digits and @/./+/-/_ only.",
                                           //         })
                                           //     } else if (error.username?.length !== 0) {
                                           //         setError({
                                           //             ...error,
                                           //             username: "",
                                           //         })
                                           //     }
                                           // }
                                           // }

                                    />
                                    {/*{error.username !== undefined && error.username.length !== 0 && (*/}
                                    {/*    <Typography*/}
                                    {/*        className="text-xs ml-2 mt-2 flex items-center gap-1 font-normal text-red-400"*/}
                                    {/*    >*/}
                                    {/*        {error.username}*/}
                                    {/*    </Typography >*/}
                                    {/*)}*/}
                                </div >
                                <div >
                                    <Input crossOrigin={"form"}
                                           color={`${darkMode ? "white" : "black"}`}
                                           label="Connection Endpoint"
                                           size="lg"
                                           autoComplete="off"
                                           value={vehicle.connection_endpoint}
                                           // error={error.username !== undefined && error.username.length !== 0}
                                           // onChange={(event) => {
                                           //     setUser({...user, username: event.target.value})
                                           //     if (!/^[\w.@+\-]+$/.test(event.target.value)) {
                                           //         setError({
                                           //             ...error,
                                           //             username: "Required. 150 characters or fewer. Letters, digits and @/./+/-/_ only.",
                                           //         })
                                           //     } else if (error.username?.length !== 0) {
                                           //         setError({
                                           //             ...error,
                                           //             username: "",
                                           //         })
                                           //     }
                                           // }
                                           // }
                                           //
                                    />
                                    {/*{error.username !== undefined && error.username.length !== 0 && (*/}
                                    {/*    <Typography*/}
                                    {/*        className="text-xs ml-2 mt-2 flex items-center gap-1 font-normal text-red-400"*/}
                                    {/*    >*/}
                                    {/*        {error.username}*/}
                                    {/*    </Typography >*/}
                                    {/*)}*/}
                                </div >
                                <div >
                                    <Select
                                        label="Connection Baudrate"
                                        size="lg"
                                        defaultValue={vehicle.connection_baudrate}
                                        // error={error.username !== undefined && error.username.length !== 0}
                                        // onChange={(event) => {
                                        //     setUser({...user, username: event.target.value})
                                        //     if (!/^[\w.@+\-]+$/.test(event.target.value)) {
                                        //         setError({
                                        //             ...error,
                                        //             username: "Required. 150 characters or fewer. Letters, digits and @/./+/-/_ only.",
                                        //         })
                                        //     } else if (error.username?.length !== 0) {
                                        //         setError({
                                        //             ...error,
                                        //             username: "",
                                        //         })
                                        //     }
                                        // }
                                        // }
                                        //
                                    >
                                        <Option>4800</Option>
                                        <Option>9600</Option>
                                        <Option>19200</Option>
                                        <Option>38400</Option>
                                        <Option>57600</Option>
                                        <Option>100000</Option>
                                        <Option>111100</Option>
                                        <Option>115200</Option>
                                        <Option>230400</Option>
                                        <Option>256000</Option>
                                        <Option>460000</Option>
                                        <Option>500000</Option>
                                        <Option>921600</Option>
                                        <Option>1500000</Option>
                                    </Select>
                                    {/*{error.username !== undefined && error.username.length !== 0 && (*/}
                                    {/*    <Typography*/}
                                    {/*        className="text-xs ml-2 mt-2 flex items-center gap-1 font-normal text-red-400"*/}
                                    {/*    >*/}
                                    {/*        {error.username}*/}
                                    {/*    </Typography >*/}
                                    {/*)}*/}
                                </div >
                                <div >
                                    <Input
                                            disabled={!vehicle.use_camera}
                                            crossOrigin={"form"}
                                           color={`${darkMode ? "white" : "black"}`}
                                           label="Camera Endpoint"
                                           size="lg"
                                           autoComplete="off"
                                           value={`${vehicle.use_camera && vehicle.camera_endpoint}`}
                                           // error={error.username !== undefined && error.username.length !== 0}
                                           // onChange={(event) => {
                                           //     setUser({...user, username: event.target.value})
                                           //     if (!/^[\w.@+\-]+$/.test(event.target.value)) {
                                           //         setError({
                                           //             ...error,
                                           //             username: "Required. 150 characters or fewer. Letters, digits and @/./+/-/_ only.",
                                           //         })
                                           //     } else if (error.username?.length !== 0) {
                                           //         setError({
                                           //             ...error,
                                           //             username: "",
                                           //         })
                                           //     }
                                           // }
                                           // }
                                           //
                                    />
                                    {/*{error.username !== undefined && error.username.length !== 0 && (*/}
                                    {/*    <Typography*/}
                                    {/*        className="text-xs ml-2 mt-2 flex items-center gap-1 font-normal text-red-400"*/}
                                    {/*    >*/}
                                    {/*        {error.username}*/}
                                    {/*    </Typography >*/}
                                    {/*)}*/}
                                </div >
                                <div >
                                    <Input crossOrigin={"form"}
                                           disabled={vehicle.use_servo.length !== 0 || !vehicle.has_servo}
                                           color={`${darkMode ? "white" : "black"}`}
                                           label="Connection Baudrate"
                                           size="lg"
                                           autoComplete="off"
                                           value={vehicle.connection_baudrate}
                                        // error={error.username !== undefined && error.username.length !== 0}
                                        // onChange={(event) => {
                                        //     setUser({...user, username: event.target.value})
                                        //     if (!/^[\w.@+\-]+$/.test(event.target.value)) {
                                        //         setError({
                                        //             ...error,
                                        //             username: "Required. 150 characters or fewer. Letters, digits and @/./+/-/_ only.",
                                        //         })
                                        //     } else if (error.username?.length !== 0) {
                                        //         setError({
                                        //             ...error,
                                        //             username: "",
                                        //         })
                                        //     }
                                        // }
                                        // }
                                        //
                                    />
                                    {/*{error.username !== undefined && error.username.length !== 0 && (*/}
                                    {/*    <Typography*/}
                                    {/*        className="text-xs ml-2 mt-2 flex items-center gap-1 font-normal text-red-400"*/}
                                    {/*    >*/}
                                    {/*        {error.username}*/}
                                    {/*    </Typography >*/}
                                    {/*)}*/}
                                </div >
                            </div>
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
                                                // onChange={event => {
                                                //     setUser({...user, is_active: Boolean(event.target.checked)})
                                                // }}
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
                                                defaultChecked={vehicle.use_servo.length !== 0 || !vehicle.has_servo}
                                                crossOrigin={`form`}
                                                id="vertical-list-svelte"
                                                ripple={false}
                                                className="hover:before:opacity-0"
                                                containerProps={{
                                                    className: "p-0",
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
    user: IUser | undefined,
    usersState:
        {
            users: IUser[],
            setUsers: React.Dispatch<React.SetStateAction<IUser[] | undefined>>,
        }
    state: {
        open: boolean,
        setOpen
            :
            React.Dispatch<React.SetStateAction<boolean>>,
    },
}

function ConfirmDialog({user, usersState: {users, setUsers}, state: {open, setOpen}}: ConfirmProps) {
    const {darkMode} = useContext(darkModeContext);
    const handleOpen = () => setOpen(!open)
    const request = useRequest();
    const handleClick = async () => {
        await request.delete(`/api/users/${user?.id}`).then((response) => {
            if (response.status === 204) {
                setUsers([...users.filter(u => u.id !== user?.id)]);
            }
            handleOpen();
        });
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
                    <Typography variant="h4" color="white" >
                        User Deletion Confirm
                    </Typography >
                </CardHeader >
                <DialogBody divider className={'text-center dark:border-blue-gray-600 dark:text-white'} >
                    Are you sure you want to delete user {user?.username}
                </DialogBody >
                <CardFooter className="pt-3" >
                    <Button {...!darkMode && {variant: "gradient"}} className={`dark:bg-d-quaternary/70`}
                            onClick={handleClick} fullWidth >
                        Delete
                    </Button >
                </CardFooter >
            </Card >
        </Dialog >
    );
}