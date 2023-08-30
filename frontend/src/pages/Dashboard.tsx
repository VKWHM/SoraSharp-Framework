import React, {createContext, useContext, useEffect, useState} from 'react';
import {useNavigate} from "react-router-dom";
import DarkModeToggle, {darkModeContext} from "../components/DarkModeToggle";
import {authContext, Authentication} from "../authentication";
import Container from "../components/elements/Container";
import {IPlugin, ISUser, IUser} from "../types/Serializers";
import axios from "axios";
import PluginRow from "../components/elements/Plugin";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faRightFromBracket} from "@fortawesome/free-solid-svg-icons";
import {Button} from "@material-tailwind/react";
import Users from "../components/Users";


export const selfContext = createContext<ISUser | undefined>(undefined);
export default function Dashboard() {
    const Auth = new Authentication(useContext(authContext));
    const {darkMode} = useContext(darkModeContext);
    const {authenticated, setAuthenticated} = useContext(authContext);
    const navigate = useNavigate();
    const [self, setSelf] = useState<ISUser>();
    const [users, setUsers] = useState<IUser[]>();
    const [plugins, setPlugins] = useState<IPlugin[]>();
    useEffect(() => {
        axios.get<ISUser>(`${window.location.protocol}//${window.location.hostname}:8000/api/users/self`)
            .then(response => {
                response.data.last_login = new Date(response.data.last_login);
                setSelf(response.data);
            })
            .catch(error => {
                if (error.response) {
                    if (error.status in [302, 403]) {
                        if (authenticated) setAuthenticated(false);
                    }
                }
                console.log(error.message)
            })
        axios.get<IUser[]>(`${window.location.protocol}//${window.location.hostname}:8000/api/users`)
            .then(response => {
                for (const user of response.data) {
                    user.last_login = new Date(user.last_login);
                }
                setUsers(response.data);
            })
            .catch(error => {
                if (error.response) {
                    if (error.status in [302, 403]) {
                        if (authenticated) setAuthenticated(false);
                    }
                }
                console.log(error.message)
            });
        axios.get<IPlugin[]>(`${window.location.protocol}//${window.location.hostname}:8000/api/plugins`)
            .then(response => setPlugins(response.data))
            .catch(error => {
                if (error.response) {
                    if (error.status in [302, 403]) {
                        if (authenticated) setAuthenticated(false);
                    }
                }
                console.log(error.message)
            });

    }, []);
    return (
        <selfContext.Provider value={self}>
            <div className={`dark:my-bg-darker dark:text-white my-bg-lighter h-screen relative`}>
                <div className={`h-full overflow-y-scroll`}>
                    <div className={`flex container justify-end mx-auto items-center py-3`}>
                        <div className={`grid justify-items-end`}>
                            <ul className={`flex items-center justify-center gap-4 dark:bg-d-secondary bg-tertiary py-2 px-3 rounded-xl my-d-shadow z-10`}>
                                <li className={`border-r-2 pr-4 border-gray-400`}>
                                    <h1 className={`pr-1 max-w-[350px] text-xl italic text-quinary dark:text-d-quinary truncate`}>{self?.name || "..."}</h1>
                                </li>
                                <li><DarkModeToggle/></li>
                                <li>
                                    <Button
                                        className={`flex items-center gap-3 w-fit`} {...darkMode ? {variant: "gradient"} : {color: "blue"}}
                                        onClick={async () => {
                                            await Auth.logout()
                                            navigate("/");
                                        }}>Logout <FontAwesomeIcon icon={faRightFromBracket}/></Button>

                                </li>
                            </ul>
                            <span
                                className={`w-fit px-3 dark:bg-d-secondary bg-tertiary my-d-shadow pt-1 mr-2 rounded-b-lg italic text-gray-500 dark:text-d-[#969696]`}>Last login: {self?.last_login && self.last_login.toLocaleString('en-US', {timeZone: 'Europe/Istanbul'})}</span>
                        </div>
                    </div>
                    <div
                        className={`container mx-auto mt-4 grid grid-cols-1 gap-5 max-h-[calc(100%*3/4)] `}>
                        {users && (
                            <Users state={{users, setUsers}}/>
                        )}
                        <Container className={`row-span-4 ${!users && "opacity-50 cursor-progress"}`}>
                            <h2 className={`text-2xl pl-7 text-left dark:text-d-quinary text-quinary`}>Plugins</h2>
                            <hr className={`my-3`}/>
                            <div className={`overflow-y-scroll max-h-[300px] sm:h-[calc(100%-50px)]`}>
                                {plugins && plugins.map((plugin) => (
                                    <PluginRow key={plugin.id} plugin={plugin}/>
                                ))}
                            </div>
                        </Container>
                        <Container className={`row-span-4 ${!users && "opacity-50 cursor-progress"}`}>
                            <h2 className={`text-2xl pl-7 text-left dark:text-d-quinary text-quinary`}>Vehicles</h2>
                            <hr className={`my-3`}/>
                            <div className={`overflow-y-scroll max-h-[300px] sm:max-h-[calc(100%-50px)]`}>
                            </div>
                        </Container>
                    </div>
                </div>
            </div>
        </selfContext.Provider>
    );
}