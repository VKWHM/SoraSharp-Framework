import {IUser} from "../types/Serializers";
import React, {useContext, useRef, useState} from "react";
import {selfContext} from "../pages/Dashboard";
import Popup from "reactjs-popup";
import Container from "./elements/Container";
import DarkModeToggle from "./DarkModeToggle";
import Form from "./elements/Form";
import Input from "./elements/Input";
import {Simulate} from "react-dom/test-utils";
import error = Simulate.error;

type Props = {
    user: IUser,
}
export function UserRow({user}: Props) {
    const self = useContext(selfContext);
    const [open, setOpen] = useState(false);
    const divRef = useRef<HTMLDivElement>(null);
    const svgRef = useRef<SVGSVGElement>(null);
    const more = (event: React.MouseEvent<HTMLButtonElement>) => {
        const target = event.target as HTMLButtonElement;
        svgRef.current?.classList.toggle('rotate-90');
        divRef.current?.classList.toggle("h-[110px]" );
    }
    return (
        <div className={`py-1 mx-1`}>
            <div ref={divRef} className={`lister shadow bg-neutral-200 dark:bg-neutral-700 rounded-xl h-[52px] overflow-hidden `}>
                <ul className={` grid items-center w-full py-3`}>
                    <li >{user.id}</li>
                    <li >{user.name}</li>
                    <li >{user.username}</li>
                    <li >{user.is_active ? (
                        <span className={`border dark:border-blue-900 border-green-400 bg-emerald-200 dark:bg-blue-700 dark:text-blue-200 text-emerald-800 px-2 py-[3px] rounded-2xl`}>Active</span>
                    ) : (
                        <span  className={`border border-rose-400 bg-rose-200 text-rose-800 dark:border-violet-800 dark:bg-violet-600 dark:text-violet-200 px-2 py-[3px] rounded-2xl`}>Inactive</span>
                    )}</li>
                    <li >
                        <button onClick={more} className={`shadow rounded-lg bg-gray-300 dark:bg-neutral-400 p-[6px]`}>
                            <svg ref={svgRef} className={`transition`} xmlns="http://www.w3.org/2000/svg" height="1em" viewBox="0 0 448 512"><path d="M8 256a56 56 0 1 1 112 0A56 56 0 1 1 8 256zm160 0a56 56 0 1 1 112 0 56 56 0 1 1 -112 0zm216-56a56 56 0 1 1 0 112 56 56 0 1 1 0-112z"/></svg>
                        </button>
                        <button className={`shadow rounded-lg bg-gray-300 dark:bg-neutral-400 p-[6px]`}>
                            <svg xmlns="http://www.w3.org/2000/svg" height="1em" viewBox="0 0 512 512"><path d="M441 58.9L453.1 71c9.4 9.4 9.4 24.6 0 33.9L424 134.1 377.9 88 407 58.9c9.4-9.4 24.6-9.4 33.9 0zM209.8 256.2L344 121.9 390.1 168 255.8 302.2c-2.9 2.9-6.5 5-10.4 6.1l-58.5 16.7 16.7-58.5c1.1-3.9 3.2-7.5 6.1-10.4zM373.1 25L175.8 222.2c-8.7 8.7-15 19.4-18.3 31.1l-28.6 100c-2.4 8.4-.1 17.4 6.1 23.6s15.2 8.5 23.6 6.1l100-28.6c11.8-3.4 22.5-9.7 31.1-18.3L487 138.9c28.1-28.1 28.1-73.7 0-101.8L474.9 25C446.8-3.1 401.2-3.1 373.1 25zM88 64C39.4 64 0 103.4 0 152V424c0 48.6 39.4 88 88 88H360c48.6 0 88-39.4 88-88V312c0-13.3-10.7-24-24-24s-24 10.7-24 24V424c0 22.1-17.9 40-40 40H88c-22.1 0-40-17.9-40-40V152c0-22.1 17.9-40 40-40H200c13.3 0 24-10.7 24-24s-10.7-24-24-24H88z"/></svg>
                        </button>
                        {user.id !== self?.id && (
                            <button className={`shadow rounded-lg bg-gray-300 dark:bg-neutral-400 p-[6px]`}>
                                <svg xmlns="http://www.w3.org/2000/svg" height="1em" viewBox="0 0 448 512"><path d="M170.5 51.6L151.5 80h145l-19-28.4c-1.5-2.2-4-3.6-6.7-3.6H177.1c-2.7 0-5.2 1.3-6.7 3.6zm147-26.6L354.2 80H368h48 8c13.3 0 24 10.7 24 24s-10.7 24-24 24h-8V432c0 44.2-35.8 80-80 80H112c-44.2 0-80-35.8-80-80V128H24c-13.3 0-24-10.7-24-24S10.7 80 24 80h8H80 93.8l36.7-55.1C140.9 9.4 158.4 0 177.1 0h93.7c18.7 0 36.2 9.4 46.6 24.9zM80 128V432c0 17.7 14.3 32 32 32H336c17.7 0 32-14.3 32-32V128H80zm80 64V400c0 8.8-7.2 16-16 16s-16-7.2-16-16V192c0-8.8 7.2-16 16-16s16 7.2 16 16zm80 0V400c0 8.8-7.2 16-16 16s-16-7.2-16-16V192c0-8.8 7.2-16 16-16s16 7.2 16 16zm80 0V400c0 8.8-7.2 16-16 16s-16-7.2-16-16V192c0-8.8 7.2-16 16-16s16 7.2 16 16z"/></svg>
                            </button>
                        )}
                    </li>
                </ul>
                <div className={`mt-1 mx-4`}>
                    <hr/>
                </div>
                <div className={`flex py-2 px-4 justify-between items-center`}>
                    <div className={`italic `}>Last login: {user.last_login.toLocaleString('en-US', { timeZone: 'Europe/Istanbul' })}</div>
                    {user.is_superuser && (
                        <div>
                            <span className={`dark:border-emerald-800 dark:bg-emerald-600 dark:text-emerald-200 flex gap-2 justify-center items-center border border-orange-400 bg-orange-200 text-orange-800 px-2 py-1 rounded-2xl`}>
                                Super User
                            </span>
                        </div>
                    )}
                </div>
            </div>
            <Popup open={!open} className={''}>
                <div className={``}>
                    <UserFormContainer user={user} />
                </div>
            </Popup>
        </div>
    );
}

type UFProps = {
    user: IUser
}
export function UserFormContainer({user}: UFProps) {
    type FUser = IUser & {
        username: {
            value: string,
            error: string,
        }
        password: {
            value: string,
            error: string,
        }
        nick_name: {
            value: string,
            error: string,
        }
    }
    const fUser: FUser = Object.assign({}, user, {
        nick_name: {
            value: user.name,
            error: "",
        },
        password: {
            value: "",
            error: "",
        },
        username: {
            value: user.username,
            error: "",
        },
    });
    const [sUser, setSUser] = useState(fUser);
    return (
            <div className="w-full max-w-md mx-4">
                <div className="flex">
                    <Container>
                        <div className={"mb-2"}>
                            <div className={"flex justify-between"}>
                                <h3 className="text-2xl font-semibold mb-2">Edit {sUser.username.value}</h3>
                                <DarkModeToggle />
                            </div>
                        </div>
                        <hr/>
                        <Form button_text={"Login"}>
                            <Input data={sUser.username}  type="text" name="username" placeholder="Username"/>
                            <Input data={sUser.nick_name} type="text" name="nick_name" placeholder="Nickname"/>
                            <Input data={sUser.password} type="password" name="password" placeholder="Password"/>
                        </Form>
                    </Container>
                </div>
            </div>
    );

}

