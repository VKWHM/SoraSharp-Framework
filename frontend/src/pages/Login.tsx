import {useNavigate} from "react-router-dom";
import React, {useContext, useReducer} from 'react';
import {Authentication} from "../authentication";
import Form from "../components/elements/Form";
import DarkModeToggle, {darkModeContext} from "../components/DarkModeToggle";
import {authContext} from "../authentication";
import {Navigate} from "react-router";
import Container from "../components/elements/Container";
import {Input} from "@material-tailwind/react";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faCircleUser, faKey, faUser} from "@fortawesome/free-solid-svg-icons";
import {useRequest} from "../components/Hooks";
interface State {
    username: {
        value: string,
        error: string,
    },
    password: {
        value: string,
        error: string,
    },
}

const initialState: State = {
    username: {
        value: "",
        error: "",
    },
    password: {
        value: "",
        error: "",
    },
}

const reducer = (state: State, action: {type: string, payload: string})  => {
    switch (action.type) {
        case "username":
            const username = action.payload;
            if (!/^[\w.@+-]+$/.test(action.payload)) {
                return {
                    ...state,
                    username: {
                        value: username,
                        error: "Invalid username",
                    }
                }
            } else {
                return {
                    ...state,
                    username: {
                        value: username,
                        error: "",
                    }
                }
            }
        case "password":
            return {
                ...state,
                password: {
                    value: action.payload,
                    error: action.payload.length > 0 ? "" : "Password cannot be empty"
                }
            }
        case "validate":
            let newState: State = {...state}
            for (const key in state) {
                if (state[key as keyof State].value.length === 0) {
                    newState[key as keyof State].error = "This Field Required";
                }
            }
            return newState;
        default:
            return state;
    }
}
export default function Login() {
    const navigate = useNavigate();
    const {darkMode} = useContext(darkModeContext);
    const {authenticated} = useContext(authContext);
    const Auth = new Authentication(useContext(authContext))
    const [state, dispatch] = useReducer(reducer, initialState);
    const [error, setError] = React.useState<string>("");
    if (authenticated) return <Navigate to={"/dashboard"}/>
    const submitHandler = async (event: React.ChangeEvent<HTMLFormElement>) => {
        if (!(state.username.value && state.password.value)) {
            dispatch({type: "validate", payload: ""})
            return
        }
        const {username: {value: username}, password: {value: password}} = state;
        const status = await Auth.login(username, password);
        if (!status) {
            setError("Invalid username or password");
            setTimeout(() => setError(""), 5000);
        } else {
            setError("Something went wrong")
            setTimeout(() => setError(""), 5000);
        }
    }
    return (
            <div className="dark:my-bg-darker my-bg-lighter flex justify-center items-center h-screen shadow drop-shadow-2xl shadow-black">
                <div className="w-full max-w-md mx-4">
                    <div className="flex">
                        <Container className={`w-full`}>
                            <div className={"mb-2"}>
                                <div className={"flex justify-between"}>
                                    <h3 className="text-2xl font-semibold text-blue-gray-900 dark:text-d-quinary">Login to your account</h3>
                                    <DarkModeToggle />
                                </div>
                                <p className="mt-1 text-gray-500">UAV Control Interface</p>
                            </div>
                            <hr/>
                            {error && <div className={"text-center mt-1 text-red-500"}>{error}</div>}

                            <Form button_text={"Login"} handler={submitHandler}>
                                <Input crossOrigin={"Form"} type="text" name="username" label="Username" color={`${darkMode ? "white" : "blue"}`} icon={<FontAwesomeIcon icon={faCircleUser} />} {...state.username.error && {error: true}} value={state.username.value} onChange={(event) => dispatch({type: "username", payload: event.target.value})}/>
                                <Input crossOrigin={"Form"} type="password" name="password" label="Password" color={`${darkMode ? "white" : "blue"}`} icon={<FontAwesomeIcon icon={faKey} />} {...state.password.error && {error: true}} value={state.password.value} onChange={(event) => dispatch({type: "password", payload: event.target.value})}/>
                            </Form>
                        </Container>
                    </div>
                </div>
            </div>
    );
}