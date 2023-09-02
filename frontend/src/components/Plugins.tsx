import {IPlugin, IUser, PTypes} from "../types/Serializers";
import React, {memo, useContext, useEffect, useMemo, useState} from "react";
import {selfContext} from "../pages/Dashboard";
import {darkModeContext} from "./DarkModeToggle";
import {
    Button,
    Card,
    CardBody, CardFooter,
    CardHeader, Checkbox,
    Chip,
    Dialog, DialogBody,
    IconButton, Input, List, ListItem, ListItemPrefix,
    Tooltip,
    Typography
} from "@material-tailwind/react";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {
    faListCheck, faMicrochip, faPause,
    faPenToSquare, faPlay,
    faPlugCirclePlus,
    faScrewdriverWrench,
    faTrashCan,
    faUserPlus
} from "@fortawesome/free-solid-svg-icons";
import {AxiosResponse, isAxiosError} from "axios";
import {usePlugins, useRequest, useUsers} from "./Hooks";
import axios from "axios/index";

export default function Plugins() {
    const [plugins, setPlugins] = usePlugins();
    const [plugin, setPlugin] = useState<IPlugin>();
    const {darkMode} = useContext(darkModeContext);

    const [key, setKey] = useState(0);
    const [dialogOpen, setDialogOpen] = useState<boolean>(false);
    const [confirmOpen, setConfirmOpen] = useState<boolean>(false);
    return (
        <Card
            className={`dark:bg-d-secondary w-full row-span-4 ${!plugins && "opacity-60 cursor-progress"} shadow-[2px_2px_30px_#c9c9c9] dark:shadow-[2px_2px_30px_rgba(0,0,0,0.75)]`} >
            {/*{plugins && (*/}
            {/*    <>*/}
            {/*        <DialogWithForm key={key} userState={{user, setUser}} state={{open: formOpen, setOpen: setFormOpen}}*/}
            {/*                        usersState={{users, setUsers}}/>*/}
            {/*        <ConfirmDialog user={user} usersState={{users, setUsers}}*/}
            {/*                       state={{open: confirmOpen, setOpen: setConfirmOpen}}/>*/}
            {/*    </>*/}
            {/*)}*/}
            <CardHeader floated={false} shadow={false} className={`dark:bg-d-secondary rounded-none overflow-visible`} >
                <div className={`mb-3 flex items-center justify-between gap-8`} >
                    <div >
                        <Typography variant="h5" {...!darkMode && {color: "blue-gray"}}
                                    className={`dark:text-d-quinary`} >
                            Plugins list
                        </Typography >
                        <Typography variant="small" {...!darkMode && {color: "gray"}}
                                    className="mt-1 font-normal dark:text-gray-400" >
                            See information and status of plugins.
                        </Typography >
                    </div >
                    <div >
                        <Button onClick={() => {
                            // setKey(prev => ++prev)
                            // setUser({
                            //     id: 0,
                            //     username: "",
                            //     name: "",
                            //     is_active: true,
                            //     is_superuser: false,
                            //     last_login: "",
                            // });
                            // setFormOpen(true);
                            return;
                        }}
                                className="flex items-center gap-3 dark:bg-d-quaternary/70" size="sm" >
                            <FontAwesomeIcon className="h-4 w-4" icon={faPlugCirclePlus} /> <span
                            className={`text-xs`} >Add plugin</span >
                        </Button >
                    </div >
                </div >
            </CardHeader >
            <CardBody className={`overflow-scroll px-0 max-h-[300px] rounded-b-2xl`} >
                <table className="w-full min-w-max table-auto text-center" >
                    <thead >
                    <tr >
                        {["Plugin Name", "Status", "Type", ""].map((head) => (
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
                    {plugins && plugins.map((plugin) => <Row key={plugin.id} plugin={plugin}
                                                             dialogState={{dOpen: dialogOpen, setDOpen: setDialogOpen}}
                                                             confirmState={{
                                                                 cOpen: confirmOpen,
                                                                 setCOpen: setConfirmOpen
                                                             }} setKey={setKey} setPlugin={setPlugin} />)}
                    </tbody >
                </table >
            </CardBody >
        </Card >
    );
}

type RowProps = {
    plugin: IPlugin,
    dialogState: {
        dOpen: boolean,
        setDOpen: React.Dispatch<React.SetStateAction<boolean>>,
    }
    confirmState: {
        cOpen: boolean,
        setCOpen: React.Dispatch<React.SetStateAction<boolean>>,
    }
    setKey: React.Dispatch<React.SetStateAction<number>>,
    setPlugin: React.Dispatch<React.SetStateAction<IPlugin | undefined>>,
}

const Row = memo(function ({plugin, ...props}: RowProps) {
    const {id, information, is_enable, type} = plugin;
    const classes = "p-4 ";

    const {darkMode} = useContext(darkModeContext);

    const [status, setStatus] = useState<boolean>(is_enable);
    const [loading, setLoading] = useState<boolean>(false);
    const request = useRequest();

    const changePluginStatus = async (event: React.MouseEvent<HTMLButtonElement>) => {
        const target = event.target as HTMLButtonElement;
        setLoading(true);
        await request.put(`/api/plugins/${plugin.id}`, {is_enable: !status})
            .then(resposne => setStatus(resposne.data.is_enable))
            .catch(error => console.log(error.message))
        setLoading(false);
    }

    let plugin_type;
    switch (type) {
        case PTypes.DRONE_MISSION_CONTROLLER:
            // @ts-ignore
            plugin_type = (<><FontAwesomeIcon icon={faListCheck} fade /> Mission</>);
            break;
        case PTypes.DRONE_PLUGIN:
            plugin_type = (<><FontAwesomeIcon icon={faScrewdriverWrench} beatFade /> Helper</>);
            break
        case PTypes.AI_ALGORITHM:
            plugin_type = (<><FontAwesomeIcon icon={faMicrochip} flip={"both"} /> Mission</>);
            break;
    }
    return (
        <tr className={`even:bg-blue-gray-50/50`} >
            <td className={classes} >
                <div className="flex items-center gap-3 justify-center" >
                    <div className="flex flex-col" >
                        <Typography
                            variant="small"
{...!darkMode && {color: "blue-gray"}}
className="font-normal dark:text-white"                        >
                            {information.name}
                        </Typography >
                        <Typography
                            variant="small"
                            {...darkMode && {color: "blue-gray"}}
                            className="font-normal opacity-70 text-white"
                        >
                            {information.version}
                        </Typography >
                    </div >
                </div >
            </td >
            <td className={classes} >
                <div className="w-max flex gap-3 mx-auto" >
                    <Chip
                        {...darkMode ? {variant: "filled"} : {variant: "ghost"}}
                        size="sm"
                        value={status ? "enabled" : "disabled"}
                        color={status ? "green" : "red"}
                    />
                </div >
            </td >
            <td className={classes} >
                <Typography
                    variant="h6"
                    {...!darkMode && {color: "blue-gray"}}
                    className="font-normal px-5 flex justify-center gap-3 items-center dark:text-white"
                >
                    {plugin_type}
                </Typography >
            </td >
            <td className={`${classes} flex gap-2 justify-end`} >
                <Tooltip content={`${status ? "Disable" : "Enable"} ${information.name}`} >
                    <IconButton onClick={changePluginStatus}
                                className={`shadow dark:bg-d-quaternary/70`}
                                size={"sm"} {...!darkMode && {variant: "text"}}>
                        {loading ? (
                            <svg className="animate-spin w-[14px] text-gray-800 dark:text-gray-400"
                                 xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" >
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor"
                                        strokeWidth="4" ></circle >
                                <path className="opacity-75" fill="currentColor"
                                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" ></path >
                            </svg >
                        ) : status ? (
                            <FontAwesomeIcon className="text-gray-800 dark:text-gray-400" icon={faPause} />
                        ) : (
                            <FontAwesomeIcon className="text-gray-800 dark:text-gray-400" icon={faPlay} />
                        )
                        }
                    </IconButton >
                </Tooltip >
                <Tooltip content={`Delete ${information.name}`} >
                    <IconButton onClick={() => {
                        // setUser(u);
                        // setConfirmOpen(true);
                        return;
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
    );

});

type DialogProps = {
    userState: {
        user: IUser & { password2?: string },
        setUser: React.Dispatch<React.SetStateAction<IUser & { password2?: string }>>,
    },
    usersState: {
        users: IUser[],
        setUsers: React.Dispatch<React.SetStateAction<IUser[] | undefined>>,
    },
    state: {
        open: boolean,
        setOpen: React.Dispatch<React.SetStateAction<boolean>>,
    },
}

export function DialogWithForm({userState: {user, setUser}, state, usersState: {users, setUsers}}: DialogProps) {
    const request = useRequest();
    const self = useContext(selfContext);
    const [submitStatus, setSubmitStatus] = useState({
        loading: false,
        active: false,
    })
    type Error = {
        password: string | undefined;
        password2: string | undefined;
        nick_name: string | undefined;
        username: string | undefined
    }
    const [error, setError] = useState<Error>({
        username: "",
        password: "",
        password2: "",
        nick_name: "",
    });
    const [first, setFirst] = useState(true);
    useEffect(() => {
        if (first) {
            setFirst(false);
            return;
        }
        const keys = user.id !== 0 ? ["username", "name"] : ["username", "name", "password", "password2"];
        for (const key of keys) {
            // @ts-ignore
            if (!user[key]) {
                setSubmitStatus({...submitStatus, active: false});
                return;
            }
        }
        if (!submitStatus.loading) {
            setSubmitStatus({...submitStatus, active: true});
        }
    }, [user]);
    const handleOpen = () => state.setOpen(!state.open);
    const submitHandler = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSubmitStatus({active: false, loading: true})
        user.nick_name = user.name;
        try {
            let response: AxiosResponse<IUser>;
            if (user.id === 0) { // new user
                response = await request.post(`/api/users`, user);
            } else {
                response = await request.put(`/api/users/${user.id}`, user);
            }
            if (response.status === 200) {
                setUsers([...users.map(u => {
                    if (u.id === response.data.id) {
                        return response.data;
                    }
                    return u;
                })]);
            } else if (response.status === 201) {
                users.push(response.data);
                setUsers([...users]);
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
        }
    }
    return (
        <>
            <Dialog
                size="lg"
                open={state.open}
                handler={handleOpen}
                className="bg-transparent shadow-none"
            >
                <Card className="mx-auto w-full" >
                    <CardHeader
                        variant="gradient"
                        color="blue"
                        className="mb-4 grid h-28 place-items-center"
                    >
                        <Typography variant="h3" color="white" >
                            {user.id !== 0 ? `Edit User` : `Create User`}
                        </Typography >
                    </CardHeader >
                    <form action="" onSubmit={submitHandler} >
                        <CardBody className="flex gap-4" >
                            <div className="flex-1 flex flex-col gap-4" >
                                <div >
                                    <Input crossOrigin={"form"}
                                           label="Username"
                                           size="lg"
                                           name="username"
                                           autoComplete="off"
                                           value={user?.username}
                                           error={error.username !== undefined && error.username.length !== 0}
                                           onChange={(event) => {
                                               setUser({...user, username: event.target.value})
                                               if (!/^[\w.@+\-]+$/.test(event.target.value)) {
                                                   setError({
                                                       ...error,
                                                       username: "Required. 150 characters or fewer. Letters, digits and @/./+/-/_ only.",
                                                   })
                                               } else if (error.username?.length !== 0) {
                                                   setError({
                                                       ...error,
                                                       username: "",
                                                   })
                                               }
                                           }
                                           }

                                    />
                                    {error.username !== undefined && error.username.length !== 0 && (
                                        <Typography
                                            className="text-xs ml-2 mt-2 flex items-center gap-1 font-normal text-red-400"
                                        >
                                            {error.username}
                                        </Typography >
                                    )}
                                </div >
                                <div >
                                    <Input crossOrigin={"form"}
                                           label="Nickname"
                                           size="lg"
                                           autoComplete="off"
                                           name="nick_name"
                                           value={user?.name}
                                           error={error.nick_name !== undefined && error.nick_name.length !== 0}
                                           onChange={(event) => {
                                               setUser({...user, name: event.target.value})
                                               if (!/^[a-zA-Z0-9@.+\-_ ]+$/.test(event.target.value)) {
                                                   setError({
                                                       ...error,
                                                       nick_name: "Required. 150 characters or fewer. Lowercase a-z, uppercase A-Z, numbers, and @/./+/-/_/space characters",
                                                   })
                                               } else if (error.nick_name?.length !== 0) {
                                                   setError({
                                                       ...error,
                                                       nick_name: "",
                                                   })
                                               }
                                           }
                                           }
                                    />
                                    {error.nick_name !== undefined && error.nick_name.length !== 0 && (
                                        <Typography
                                            className="text-xs ml-2 mt-2 flex items-center gap-1 font-normal text-red-400"
                                        >
                                            {error.nick_name}
                                        </Typography >
                                    )}
                                </div >
                                <div >

                                    <Input crossOrigin={"form"} label="Password" size="lg" type={`password`}
                                           error={error.password !== undefined && error.password.length !== 0}
                                           onChange={(event) => {
                                               setUser({...user, password: event.target.value})
                                               if (event.target.value.length === 0) {
                                                   setError({
                                                       ...error,
                                                       password: "Require Password.",
                                                   });
                                               } else if (user.password2 && user.password2 !== event.target.value) {
                                                   setError({
                                                       ...error,
                                                       password: "Passwords Do not Match.",
                                                   });
                                               } else {
                                                   setError({
                                                       ...error,
                                                       password: "",
                                                   });
                                               }
                                           }
                                           }
                                    />
                                    {error.password !== undefined && error.password.length !== 0 && (
                                        <Typography
                                            className="text-xs ml-2 mt-2 flex items-center gap-1 font-normal text-red-400"
                                        >
                                            {error.password}
                                        </Typography >
                                    )}
                                </div >
                                <div >

                                    <Input crossOrigin={"form"} label="Repeat Password" size="lg" type={`password`}
                                           error={error.password !== undefined && error.password.length !== 0}
                                           onChange={(event) => {
                                               setUser({...user, password2: event.target.value})
                                               if ((user.password && event.target.value.length) && user.password !== event.target.value) {
                                                   setError({
                                                       ...error,
                                                       password: "Passwords Do not Match.",
                                                   });
                                               } else {
                                                   setError({
                                                       ...error,
                                                       password: "",
                                                   });
                                               }
                                           }
                                           }
                                    />
                                </div >
                            </div >
                            <List className={'flex-1'} >
                                <ListItem className="p-0" >
                                    <label
                                        htmlFor="vertical-list-react"
                                        className="flex w-full cursor-pointer items-center px-3 py-2"
                                    >
                                        <ListItemPrefix className="mr-3" >
                                            <Checkbox
                                                disabled={(self?.id === user.id)}
                                                defaultChecked={user?.is_active}
                                                crossOrigin={`form`}
                                                id="vertical-list-react"
                                                ripple={false}
                                                className="hover:before:opacity-0"
                                                containerProps={{
                                                    className: "p-0",
                                                }}
                                                onChange={event => {
                                                    setUser({...user, is_active: Boolean(event.target.checked)})
                                                }}
                                            />
                                        </ListItemPrefix >
                                        <div >
                                            <Typography color="blue-gray" className="font-medium" >
                                                User Active
                                            </Typography >
                                            <Typography variant="small" color="gray"
                                                        className="font-normal opacity-70" >
                                                Enable this user&apos;s activity status. </Typography >
                                        </div >
                                    </label >
                                </ListItem >
                                <ListItem className="p-0" >
                                    <label
                                        htmlFor="vertical-list-svelte"
                                        className="flex w-full cursor-pointer items-center px-3 py-2"
                                    >
                                        <ListItemPrefix className="mr-3" >
                                            <Checkbox
                                                defaultChecked={true}
                                                disabled={(self?.id === user.id)}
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
                                            <Typography color="blue-gray" className="font-medium" >
                                                Password Reset Required
                                            </Typography >
                                            <Typography variant="small" color="gray"
                                                        className="font-normal opacity-70" >
                                                Require password reset upon first login.
                                            </Typography >
                                        </div >
                                    </label >
                                </ListItem >
                            </List >
                        </CardBody >
                        <CardFooter className="pt-0" >
                            <Button type="submit" variant="gradient" fullWidth
                                    className={`flex justify-center items-center gap-3`}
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
        >
            <Card className="mx-auto w-full" >
                <CardHeader
                    variant="gradient"
                    color="red"
                    className="mb-4 grid h-24 place-items-center"
                >
                    <Typography variant="h4" color="white" >
                        User Deletion Confirm
                    </Typography >
                </CardHeader >
                <DialogBody divider className={'text-center'} >
                    Are you sure you want to delete user {user?.username}
                </DialogBody >
                <CardFooter className="pt-0" >
                    <Button variant="gradient" onClick={handleClick} fullWidth >
                        Delete
                    </Button >
                </CardFooter >
            </Card >
        </Dialog >
    );
}