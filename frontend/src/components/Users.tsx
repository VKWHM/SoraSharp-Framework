import {IUser} from "../types/Serializers";
import React, {useContext, useEffect, useMemo, useState} from "react";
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
import {faPenToSquare, faTrashCan, faUserPlus} from "@fortawesome/free-solid-svg-icons";
import {AxiosResponse, isAxiosError} from "axios";
import {useRequest, useUsers} from "./Hooks";

export default function Users() {
    const [users, setUsers] = useUsers();
    const {darkMode} = useContext(darkModeContext);
    const self = useContext(selfContext);

    const [user, setUser] = useState<IUser & { password2?: string }>({
        id: 0,
        is_active: false,
        is_superuser: false,
        last_login: "",
        name: "",
        nick_name: "",
        password: "",
        username: ""
    })
    const [key, setKey] = useState(0);
    const [formOpen, setFormOpen] = useState<boolean>(false);
    const [confirmOpen, setConfirmOpen] = useState<boolean>(false);
    return (
        <Card
            className={`w-full row-span-4 dark:bg-d-secondary ${!users && "opacity-60 cursor-progress"} shadow-[2px_2px_30px_#c9c9c9] dark:shadow-[2px_2px_30px_rgba(0,0,0,0.75)]`} >
            {users && (
                <>
                    <DialogWithForm key={key} userState={{user, setUser}} state={{open: formOpen, setOpen: setFormOpen}}
                                    usersState={{users, setUsers}} />
                    <ConfirmDialog user={user} usersState={{users, setUsers}}
                                   state={{open: confirmOpen, setOpen: setConfirmOpen}} />
                </>
            )}
            <CardHeader floated={false} shadow={false} className={`dark:bg-d-secondary rounded-none overflow-visible`} >
                <div className={`mb-3 flex items-center justify-between gap-8`} >
                    <div >
                        <Typography variant="h5" {...!darkMode && {color: "blue-gray"}}
                                    className={`dark:text-d-quinary`} >
                            Users list
                        </Typography >
                        <Typography variant="small" {...!darkMode && {color: "gray"}}
                                    className="mt-1 font-normal dark:text-gray-400" >
                            See information about all members
                        </Typography >
                    </div >
                    <div >
                        <Button
                            onClick={() => {
                                setKey(prev => ++prev)
                                setUser({
                                    id: 0,
                                    username: "",
                                    name: "",
                                    is_active: true,
                                    is_superuser: false,
                                    last_login: "",
                                });
                                setFormOpen(true);
                            }}
                            className="flex items-center gap-3 dark:bg-d-quaternary/70" size="sm" >
                            <FontAwesomeIcon className="h-4 w-4" icon={faUserPlus} /> <span
                            className={`text-xs`} >Add member</span >
                        </Button >
                    </div >
                </div >
            </CardHeader >
            <CardBody className={`overflow-scroll px-0 max-h-[300px] rounded-b-2xl`} >
                <table className="w-full min-w-max table-auto text-center" >
                    <thead >
                    <tr >
                        {["Username", "Status", "Last Login", ""].map((head) => (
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
                        if (!users) return;
                        return users.map(
                            (u, index) => {
                                const {id, name, username, is_active, is_superuser, last_login} = u;
                                const date = typeof last_login === "string" ? new Date(last_login) : (last_login !== null) ? last_login as Date : new Date();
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
                                                        {...darkMode && {color: "blue-gray"}}
                                                        className="font-normal opacity-70 text-white"
                                                    >
                                                        {username}
                                                    </Typography >
                                                </div >
                                            </div >
                                        </td >
                                        <td className={classes} >
                                            <div className="w-max flex gap-3 mx-auto" >
                                                {is_superuser && (
                                                    <Chip
                                                        {...darkMode ? {variant: "filled"} : {variant: "ghost"}}
                                                        size="sm"
                                                        value={'Super'}
                                                        color="orange"
                                                    />
                                                )}
                                                <Chip
                                                    {...darkMode ? {variant: "filled"} : {variant: "ghost"}}
                                                    size="sm"
                                                    value={is_active ? "active" : "inactive"}
                                                    color={is_active ? "green" : "blue-gray"}
                                                />
                                            </div >
                                        </td >
                                        <td className={classes} >
                                            <Typography
                                                variant="small"
                                                {...!darkMode && {color: "blue-gray"}}
                                                className="font-normal dark:text-white" >
                                                {date ? date.toLocaleString('en-US', {timeZone: 'Europe/Istanbul'}) : "No Login"}
                                            </Typography >
                                        </td >
                                        <td className={`${classes} flex gap-2 justify-end`} >
                                            <Tooltip content={`Edit ${u.username}`} >
                                                <IconButton onClick={() => {
                                                    setKey(prev => prev + 1);
                                                    setUser({...u});
                                                    setFormOpen(true);
                                                }}
                                                            className={`shadow dark:bg-d-quaternary/70`}
                                                            size={"sm"} {...!darkMode && {variant: "text"}}>
                                                    <FontAwesomeIcon
                                                        className={`text-gray-800 dark:text-gray-400`}
                                                        icon={faPenToSquare} />
                                                </IconButton >
                                            </Tooltip >
                                            {id !== self?.id && (
                                                <Tooltip content={`Delete ${u.username}`} >
                                                    <IconButton onClick={() => {
                                                        setUser(u);
                                                        setConfirmOpen(true);
                                                    }}
                                                                className={`shadow dark:bg-d-quaternary/70`}
                                                                size={"sm"} {...!darkMode && {variant: "text"}}>
                                                        <FontAwesomeIcon
                                                            className={`text-gray-800 font-semibold dark:text-gray-400`}
                                                            icon={faTrashCan} />
                                                    </IconButton >
                                                </Tooltip >
                                            )}
                                        </td >
                                    </tr >
                                );
                            },
                        )
                    }, [users, darkMode])}
                    </tbody >
                </table >
            </CardBody >
        </Card >
    );
}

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
    const {darkMode} = useContext(darkModeContext);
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
        if ((!user.username || !user.name) || ((user.id === 0 || user.password) && !user.password2)) {
            setSubmitStatus({...submitStatus, active: false});
            return;
        }
        for (const msg of Object.values(error)) {
            if (msg) {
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
                <Card className="mx-auto w-full dark:bg-d-secondary" >
                    <CardHeader
                        variant="gradient"
                        color={`${!darkMode ? "blue" : "blue-gray"}`}
                        className="mb-4 grid h-20 place-items-center "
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
                                           color={`${darkMode ? "white" : "black"}`}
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
                                           color={`${darkMode ? "white" : "black"}`}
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
                                           color={`${darkMode ? "white" : "black"}`}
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
                                           color={`${darkMode ? "white" : "black"}`}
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
                                {/*    <ListItem className="p-0">*/}
                                {/*        <label*/}
                                {/*            htmlFor="vertical-list-vue"*/}
                                {/*            className="flex w-full cursor-pointer items-center px-3 py-2"*/}
                                {/*        >*/}
                                {/*            <ListItemPrefix className="mr-3">*/}
                                {/*                <Checkbox*/}
                                {/*                    disabled={(user !== undefined && self?.id === user.id) || (user?.is_superuser)}*/}
                                {/*                    defaultChecked={user !== undefined ? user.is_superuser : false}*/}
                                {/*                    crossOrigin={`form`}*/}
                                {/*                    id="vertical-list-vue"*/}
                                {/*                    ripple={false}*/}
                                {/*                    className="hover:before:opacity-0"*/}
                                {/*                    containerProps={{*/}
                                {/*                        className: "p-0",*/}
                                {/*                    }}*/}
                                {/*                />*/}
                                {/*            </ListItemPrefix>*/}
                                {/*            <div>*/}
                                {/*                <Typography color="blue-gray" className="font-medium">*/}
                                {/*                    Super User*/}
                                {/*                </Typography>*/}
                                {/*                <Typography variant="small" color="gray" className="font-normal opacity-70">*/}
                                {/*                    Superuser status grants administrative privileges.*/}
                                {/*                </Typography>*/}
                                {/*            </div>*/}
                                {/*        </label>*/}
                                {/*    </ListItem>*/}
                                <ListItem className="p-0 hover:bg-gray-300 focus:bg-gray-300 dark:hover:bg-blue-gray-300 dark:hover:text-white dark:focus:bg-blue-gray-300 dark:focus:text-white">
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
                                            <Typography color={`${darkMode ? "white" : "blue-gray"}`} className="font-medium" >
                                                User Active
                                            </Typography >
                                            <Typography variant="small" color={`${darkMode ? "white" : "gray"}`}
                                                        className="font-normal opacity-70" >
                                                Enable this user&apos;s activity status. </Typography >
                                        </div >
                                    </label >
                                </ListItem >
                                <ListItem className="p-0 hover:bg-gray-300 focus:bg-gray-300 dark:hover:bg-blue-gray-300 dark:hover:text-white dark:focus:bg-blue-gray-300 dark:focus:text-white" >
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
                                            <Typography color={`${darkMode ? "white" : "blue-gray"}`} className="font-medium" >
                                                Password Reset Required
                                            </Typography >
                                            <Typography variant="small" color={`${darkMode ? "white" : "gray"}`}
                                                        className="font-normal opacity-70" >
                                                Require password reset upon first login.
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
            <Card className="mx-auto w-full dark:bg-d-secondary">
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
                    <Button {...!darkMode && {variant: "gradient"}} className={`dark:bg-d-quaternary/70`} onClick={handleClick} fullWidth >
                        Delete
                    </Button >
                </CardFooter >
            </Card >
        </Dialog >
    );
}