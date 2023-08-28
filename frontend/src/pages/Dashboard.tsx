import React, {useContext} from 'react';
import {useNavigate} from "react-router-dom";
import DarkModeToggle from "../components/DarkModeToggle";
import {authContext, Authentication} from "../authentication";
import Button from "../components/elements/Button";
import Container from "../components/elements/Container";

export default function Dashboard() {
    const Auth = new Authentication(useContext(authContext));
    const navigate = useNavigate();
    return (
        <div className={`dark:my-bg-darker dark:text-white my-bg-lighter h-screen`}>
            <div className={`h-full overflow-y-scroll`}>
                <div className={`flex container justify-end mx-auto items-center py-3`}>
                    <ul className={`flex items-center justify-center gap-4 dark:bg-d-secondary bg-tertiary py-2 px-3 rounded-xl my-d-shadow`}>
                        <li className={`border-r-2 pr-4 border-gray-400`}>
                            <h1 className={`max-w-[300px] text-xl italic text-quinary dark:text-d-quinary truncate`}>Username</h1>
                        </li>
                        <li><DarkModeToggle /></li>
                        <li>
                            <Button onClick={async () => {
                                await Auth.logout()
                                navigate("/");
                            }}>Logout</Button>

                        </li>
                    </ul>
                </div>
                <div className={`container mx-auto mt-5 grid sm:grid-rows-4 grid-cols-1 sm:grid-cols-2 gap-5 max-h-[calc(100%*3/4)] `}>
                    <Container className={`row-span-full`}>
                        <h2 className={`text-xl text-center dark:text-d-quinary text-quinary`}>Vehicles</h2>
                        <hr className={`my-3`}/>
                        <div className={`overflow-y-scroll max-h-[300px] sm:max-h-[calc(100%-50px)]`}>
                        </div>
                    </Container>
                    <Container className={`row-span-2`}>
                        <h2 className={`text-xl text-center dark:text-d-quinary text-quinary`}>Users</h2>
                        <hr className={`my-3`}/>
                        <div className={`overflow-y-scroll max-h-[300px] sm:h-[calc(100%-50px)]`}>
                        </div>
                    </Container>
                    <Container className={`row-span-2`}>
                        <h2 className={`text-xl text-center dark:text-d-quinary text-quinary`}>Plugins</h2>
                        <hr className={`my-3`}/>
                        <div className={`overflow-y-scroll max-h-[300px] sm:h-[calc(100%-50px)]`}>
                        </div>
                    </Container>
                </div>
            </div>
        </div>
    );
}