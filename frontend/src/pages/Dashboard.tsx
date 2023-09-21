import React, {createContext, useContext} from 'react';
import {useNavigate} from "react-router-dom";
import DarkModeToggle, {darkModeContext} from "../components/elements/DarkModeToggle";
import {authContext, Authentication} from "../authentication";
import {ISUser} from "../types/Serializers";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faRightFromBracket} from "@fortawesome/free-solid-svg-icons";
import {Button, Typography} from "@material-tailwind/react";
import Users from "../components/Users";
import Plugins from "../components/Plugins";
import {useSelfUser} from "../components/Hooks";
import Vehicles from "../components/Vehicles";
import Page from "../components/elements/Page";

export const selfContext = createContext<ISUser | undefined>(undefined);
export default function Dashboard() {
    const Auth = new Authentication(useContext(authContext));
    const {darkMode} = useContext(darkModeContext);
    const navigate = useNavigate();
    const [self] = useSelfUser();
    return (
        <selfContext.Provider value={self} >
            <Page>
                <div className={`flex container justify-end mx-auto items-center py-3 `} >
                    <div className={`grid justify-items-end`} >
                        <ul className={`flex items-center justify-center gap-4 dark:bg-d-secondary bg-tertiary py-2 px-3 rounded-xl  shadow-[2px_2px_30px_#c9c9c9] dark:shadow-[2px_0px_30px_rgba(0,0,0,0.75)]  z-10`} >
                            <li className={`border-r-2 pr-4 border-gray-400`} >
                                <Typography className={`pr-1 min-w-[100px] max-w-[350px] text-center text-xl italic dark:text-d-quinary truncate`} {...!darkMode && {color: "blue-gray"}}>{self?.name || "..."}</Typography >
                            </li >
                            <li ><DarkModeToggle /></li >
                            <li >
                                <Button
                                    className={`flex items-center gap-3 w-fit dark:bg-d-quaternary/70`}
                                    onClick={async () => {
                                        await Auth.logout()
                                        navigate("/");
                                    }} >Logout <FontAwesomeIcon icon={faRightFromBracket} /></Button >

                            </li >
                        </ul >
                        <Typography
                            className={`w-fit px-3 dark:bg-d-secondary bg-tertiary  shadow-[2px_2px_30px_#c9c9c9]  dark:shadow-[2px_2px_30px_rgba(0,0,0,0.75)] pt-1 mr-2 rounded-b-lg italic text-gray-600 dark:text-gray-300`} >Last login: {self?.last_login && new Date(self.last_login).toLocaleString('en-US', {timeZone: 'Europe/Istanbul'})}</Typography >
                    </div >
                </div >
                <div
                    className={`container mx-auto mt-4 grid grid-cols-1 gap-5 pb-[50px]`} >
                    <Users />
                    <Plugins />
                    <Vehicles />
                </div >
            </Page>
        </selfContext.Provider >
    );
}