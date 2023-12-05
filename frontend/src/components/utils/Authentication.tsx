import React, {JSX, useContext} from 'react';
import {Navigate} from "react-router";
import axios from "axios";
import {alertContext, AuthContext, authContext, selfContext} from "./Contexts";
import {useSelfUser} from "./Hooks";


type Props = {
    children: JSX.Element | Iterable<JSX.Element>
    check_password_reset?: boolean
}
export function RequireAuth({ children, check_password_reset }: Props): JSX.Element{
    const {authenticated} = useContext(authContext);
    const [self] = useSelfUser();
    const alert = useContext(alertContext);

    if (!authenticated) {
        return <Navigate to={"/"} replace/>
    }
    if (check_password_reset && self?.reset_password) {
        alert("Please reset your password before continue.", "amber")
        return <Navigate to={"/reset_password"} replace/>
    }
    return (
        <selfContext.Provider value={self} >
            {children}
        </selfContext.Provider >
    )
}

export class Authentication {
    constructor(private context: AuthContext ) {}
    static async getCsrf(): Promise<string> {
        return axios.get<{csrftoken: string}>(`${window.location.protocol}//${window.location.hostname}:8000/api/get_csrf_token`).then(response => {
            return response.data.csrftoken;
        }).catch(() => {
            return ""
            });
    }
    async login(username: string, password: string, csrf: boolean = false): Promise<boolean | undefined> {
        if (csrf) {
            axios.defaults.headers["X-CSRFToken"] = await Authentication.getCsrf();

        }
        const code = await axios.post(`${window.location.protocol}//${window.location.hostname}:8000/api/login`, {username, password}, {
            withCredentials: true,
        })
            .then(response => response.status)
            .catch(error => error.response?.status)
        switch (code) {
            case 200:
                this.context.setAuthenticated(true);
                return true;
            case 401:
                return false;
            case 403:
                if (!csrf) {
                    return this.login(username, password, true);
                }
                return undefined;
            default:
                return undefined;
        }
    }

    async logout() {
        await axios.get(`${window.location.protocol}//${window.location.hostname}:8000/api/logout`);
        this.context.setAuthenticated(false);
    }
}
