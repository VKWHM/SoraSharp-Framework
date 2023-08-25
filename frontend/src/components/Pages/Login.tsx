import {useNavigate} from "react-router-dom";
import React, {useReducer} from 'react';
import axios, {AxiosError} from "axios";
import Input from "../Elements/Input";
import Form from "../Elements/Form";
import DarkModeToggle from "../DarkModeToggle";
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
            if (!/^[\w.@+-]+/.test(action.payload)) {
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
        default:
            return state;
    }
}
export default function Login() {
    const navigate = useNavigate();
    const [state, dispatch] = useReducer(reducer, initialState);
    const [error, setError] = React.useState<string>("");
    const submitHandler = async (event: React.ChangeEvent<HTMLFormElement>) => {
        event.preventDefault();
        for (const key in state) {
            // fix this
            if (state[key as keyof State].value.length === 0) {
                state[key as keyof State].error = "Invalid input";
                return;
            }
        }
        const {username: {value: username}, password: {value: password}} = state;
        try {
            const response = await axios.post("/api/login", {username, password});
            if (response.status === 302) {
                navigate(response.data.redirect);
            }
        } catch(e) {
            if (axios.isAxiosError(e)) {
                const error = e as AxiosError;
                if (e.response?.status === 401) {
                    setError("Invalid username or password");
                    setTimeout(() => setError(""), 5000);
                } else {
                    setError("Something went wrong")
                    setTimeout(() => setError(""), 5000);
                }

            }
        }

    }
    return (
            <div className=" dark:my-bg-darker my-bg-lighter flex justify-center items-center h-screen shadow drop-shadow-2xl shadow-black">
                <div className="w-full max-w-md mx-4">
                    <div className="flex">
                        <div className="transition-colors duration-200 my-shadow dark:my-d-shadow dark:bg-d-secondary dark:text-white bg-white rounded-lg p-5" >
                            <div className={"flex justify-between"}>
                                <h3 className="text-2xl font-semibold">Login to your account</h3>
                                <DarkModeToggle />
                            </div>
                            <p className="mt-1 text-gray-500">UAV Control Interface</p>
                            <hr className={"my-2"}/>
                            {error && <div className={"text-center mt-1 text-red-500"}>{error}</div>}

                            <Form button_text={"Login"} handler={submitHandler}>
                                <Input data={state.username} handler={(event) => dispatch({type: "username", payload: event.target.value})} type="text" name="username" placeholder="Username"/>
                                <Input data={state.password} handler={(event) => dispatch({type: "password", payload: event.target.value})} type="password" name="password" placeholder="Password"/>
                            </Form>
                        </div>
                    </div>
                </div>
            </div>
    );
}