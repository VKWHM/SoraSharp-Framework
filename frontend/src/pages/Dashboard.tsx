import React, {createContext, useContext} from 'react';
import {useNavigate} from "react-router-dom";
import DarkModeToggle, {darkModeContext} from "../components/DarkModeToggle";
import {authContext, Authentication} from "../authentication";
import Container from "../components/elements/Container";
import {ISUser} from "../types/Serializers";
import PluginRow from "../components/elements/Plugin";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faRightFromBracket} from "@fortawesome/free-solid-svg-icons";
import {Button} from "@material-tailwind/react";
import Users from "../components/Users";
import Plugins from "../components/Plugins";
import {useRequest, useSelfUser} from "../components/Hooks";

export const selfContext = createContext<ISUser | undefined>(undefined);
export default function Dashboard() {
    const Auth = new Authentication(useContext(authContext));
    const {darkMode} = useContext(darkModeContext);
    const navigate = useNavigate();
    const [self, setSelf] = useSelfUser();
    return (
        <selfContext.Provider value={self} >
            <div className={`dark:my-bg-darker dark:text-white my-bg-lighter h-screen relative`} >
                <div className={`h-full overflow-y-scroll`} >
                    <div className={`flex container justify-end mx-auto items-center py-3 `} >
                        <div className={`grid justify-items-end`} >
                            <ul className={`flex items-center justify-center gap-4 dark:bg-d-secondary bg-tertiary py-2 px-3 rounded-xl  shadow-[2px_2px_30px_#c9c9c9] dark:shadow-[2px_0px_30px_rgba(0,0,0,0.75)]  z-10`} >
                                <li className={`border-r-2 pr-4 border-gray-400`} >
                                    <h1 className={`pr-1 min-w-[100px] max-w-[350px] text-center text-xl italic text-primary dark:text-d-quinary truncate`} >{self?.name || "..."}</h1 >
                                </li >
                                <li ><DarkModeToggle /></li >
                                <li >
                                    <Button
                                        {...!darkMode && {color: "blue"}}
                                        className={`flex items-center gap-3 w-fit dark:bg-d-quaternary/70`}
                                        onClick={async () => {
                                            await Auth.logout()
                                            navigate("/");
                                        }} >Logout <FontAwesomeIcon icon={faRightFromBracket} /></Button >

                                </li >
                            </ul >
                            <span
                                className={`w-fit px-3 dark:bg-d-secondary bg-tertiary  shadow-[2px_2px_30px_#c9c9c9]  dark:shadow-[2px_2px_30px_rgba(0,0,0,0.75)] pt-1 mr-2 rounded-b-lg italic text-gray-500 dark:text-gray-300`} >Last login: {self?.last_login && self.last_login.toLocaleString('en-US', {timeZone: 'Europe/Istanbul'})}</span >
                        </div >
                    </div >
                    <div
                        className={`container mx-auto mt-4 grid grid-cols-1 gap-5 pb-[50px]`} >
                        <Users />
                        <Plugins />
                        {/*<Container className={`row-span-4 ${!users && "opacity-50 cursor-progress"}`} >*/}
                        {/*    <h2 className={`text-2xl pl-7 text-left dark:text-d-quinary text-quinary`} >Plugins</h2 >*/}
                        {/*    <hr className={`my-3`} />*/}
                        {/*    <div className={`overflow-y-scroll max-h-[300px] sm:h-[calc(100%-50px)]`} >*/}
                        {/*        {plugins && plugins.map((plugin) => (*/}
                        {/*            <PluginRow key={plugin.id} plugin={plugin} />*/}
                        {/*        ))}*/}
                        {/*    </div >*/}
                        {/*</Container >*/}
                        {/*<Container className={`row-span-4 ${!users && "opacity-50 cursor-progress"}`} >*/}
                        {/*    <h2 className={`text-2xl pl-7 text-left dark:text-d-quinary text-quinary`} >Vehicles</h2 >*/}
                        {/*    <hr className={`my-3`} />*/}
                        {/*    <div className={`overflow-y-scroll max-h-[300px] sm:max-h-[calc(100%-50px)]`} >*/}
                        {/*    </div >*/}
                        {/*</Container >*/}
                    </div >
                </div >
            </div >
        </selfContext.Provider >
    );
}