import React, {useContext} from 'react';
import {useNavigate} from "react-router-dom";
import DarkModeToggle from "../components/DarkModeToggle";
import {authContext, Authentication} from "../authentication";
import Button from "../components/elements/Button";

export default function Dashboard() {
    const Auth = new Authentication(useContext(authContext));
    const navigate = useNavigate();
    return (
        <div className={`dark:my-bg-darker dark:text-white my-bg-lighter h-screen`}>
            <div className={`container flex justify-between mx-auto items-center py-3`}>
                <h1 className={`text-2xl`}>User Name</h1>
                <ul className={`flex items-center justify-center gap-4 dark:bg-gray-700 bg-gray-300 p-2 rounded-xl`}>
                    <li><DarkModeToggle /></li>
                    <li>
                        <Button onClick={async () => {
                            await Auth.logout()
                            navigate("/");
                        }}>Logout</Button>

                    </li>
                </ul>
            </div>
        </div>
    );
}