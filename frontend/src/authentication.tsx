import React, {createContext, JSX, useContext} from 'react';
import {Navigate} from "react-router";
import axios from "axios";

export type AuthContext = {
    authenticated: boolean
    setAuthenticated: React.Dispatch<React.SetStateAction<boolean>>
}
export const authContext = createContext<AuthContext>({
    authenticated: false,
    setAuthenticated: auth => {}
})
type Props = {
    children: JSX.Element | Iterable<JSX.Element>
}
export function RequireAuth({ children }: Props): JSX.Element{
    const {authenticated} = useContext(authContext);
    if (!authenticated) {
        return <Navigate to={"/"} replace/>
    }
    return (
        <>
            {children}
        </>
    )
}

export class Authentication {
    constructor(private context: AuthContext ) {}
    static getCsrf(): Promise<string> {
        return axios.get<{csrftoken: string}>(`${window.location.protocol}//${window.location.hostname}:8000/api/get_csrf_token`).then(response => {
            return response.data.csrftoken;
        }).catch(error => {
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
