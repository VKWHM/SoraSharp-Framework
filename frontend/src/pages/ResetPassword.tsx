import {useContext, useReducer} from 'react';
import Form from "$/components/elements/Form";
import DarkModeToggle from "$/components/elements/DarkModeToggle";
import Container from "$/components/elements/Container";
import {Input, Typography} from "@material-tailwind/react";
import {alertContext, authContext, darkModeContext, selfContext} from "$/components/utils/Contexts";
import {useRequest} from "$/components/utils/Hooks";
interface State {
    password: {
        value: string,
        error: string,
    },
    password2: {
        value: string,
        error: string,
    },
}

const initialState: State = {
    password: {
        value: "",
        error: "",
    },
    password2: {
        value: "",
        error: "",
    },
}

const reducer = (state: State, action: {type: string, payload: string, error?: string })  => {
    switch (action.type) {
        case "password":
            if (action.error !== undefined) {
                state.password.error = action.error;
                return {...state};
            } else {
                state.password.value = action.payload;
            }
            if (action.payload.length < 8) {
                state.password.error = "Password must be at least 8 characters long"
            } else if (!/[a-z]/.test(action.payload)) {
                state.password.error = "Password must contain at least one lowercase letter"
            } else {
                state.password.error = ""
                state.password2.error = ""
            }
            if (state.password2.value.length > 0 && state.password2.value !== action.payload) {
                state.password2.error = "Passwords do not match"
            }
            return {
                ...state,
            };
        case "password2":
            if (action.error !== undefined) {
                state.password2.error = action.error;
                return {...state};
            } else {
                state.password2.value = action.payload;
            }
            if (state.password.value !== action.payload) {
                state.password2.error = "Passwords do not match"
            } else {
                state.password2.error = ""
            }
            return {
                ...state,
            };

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
export default function ResetPassword() {
    const {darkMode} = useContext(darkModeContext);
    const request = useRequest()
    const {name} = useContext(selfContext)!;
    const {success: alert} = useContext(alertContext);
    const {setAuthenticated} = useContext(authContext);
    const [state, dispatch] = useReducer(reducer, initialState);
    const submitHandler = async () => {
        if (!(state.password.value && state.password2.value)) {
            dispatch({type: "validate", payload: ""})
            return
        }
        const {password: {value: password}} = state;
        await request.put("/api/users/self", {password, reset_password: false})
            .then(response => {
                if (response.status === 200) {
                    alert("Password changed successfully");
                    setAuthenticated(false);
                }
            })
            .catch(error => {
                if (error.response.status === 400) {
                    for (const key in error.response.data) {
                        dispatch({type: key, payload: "", error: error.response.data[key as keyof State][0] as string})
                    }
                }
            })
    }
    return (
            <div className="dark:my-bg-darker my-bg-lighter flex justify-center items-center h-screen shadow drop-shadow-2xl shadow-black">
                <div className="w-full max-w-md mx-4">
                    <div className="flex">
                        <Container className={`w-full`}>
                            <div className={"mb-2"}>
                                <div className={"flex justify-between"}>
                                    <h3 className="text-2xl font-semibold text-blue-gray-900 dark:text-d-quinary">Change your password</h3>
                                    <DarkModeToggle />
                                </div>
                                <p className="mt-1 text-gray-500">User: {name}</p>
                            </div>
                            <hr/>
                            <Form button_text={"Reset"} handler={submitHandler}>
                                <div>
                                    <Input
                                        crossOrigin={""}
                                        type="password"
                                        name="password"
                                        label="Password"
                                        {...darkMode && {color: "white"}}
                                        {...state.password.error && {error: true}}
                                        value={state.password.value}
                                        onChange={(event) => dispatch({type: "password", payload: event.target.value})}
                                    />
                                    {state.password.error && (
                                        <Typography
                                            className="text-xs ml-2 mt-2 flex items-center gap-1 font-normal text-red-400"
                                            placeholder={undefined}                                        >
                                            {state.password.error}
                                        </Typography>
                                    )}
                                </div>
                                <div>
                                    <Input
                                        crossOrigin={""}
                                        type="password"
                                        name="password2"
                                        label="Repeat Password"
                                        {...darkMode && {color: "white"}}
                                        {...state.password2.error && {error: true}}
                                        value={state.password2.value} onChange={(event) => dispatch({type: "password2", payload: event.target.value})}
                                    />
                                    {state.password2.error && (
                                        <Typography
                                            className="text-xs ml-2 mt-2 flex items-center gap-1 font-normal text-red-400"
                                            placeholder={undefined}                                        >
                                            {state.password2.error}
                                        </Typography>
                                    )}
                                </div>
                            </Form>
                        </Container>
                    </div>
                </div>
            </div>
    );
}