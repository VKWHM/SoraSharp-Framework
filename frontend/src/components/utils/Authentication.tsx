import {JSX, useContext} from 'react';
import {Navigate} from "react-router";
import axios from "axios";
import {alertContext, AuthContext, authContext, selfContext} from "./Contexts";
import {useSelfUser} from "./Hooks";
import {URL_ORIGIN} from "$/components/utils/Url.ts";


type Props = {
    children: JSX.Element | Iterable<JSX.Element>
    check_password_reset?: boolean
}
export function RequireAuth({ children, check_password_reset }: Props): JSX.Element{
    const {authenticated} = useContext(authContext);
    const [self] = useSelfUser();
    const {warning: alertWarning} = useContext(alertContext);

    if (!authenticated) {
        return <Navigate to={"/"} replace/>
    }
    if (check_password_reset && self?.reset_password) {
        alertWarning("Please reset your password before continue.");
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
        return axios.get<{csrftoken: string}>(`${URL_ORIGIN}/api/get_csrf_token`).then(response => {
            return response.data.csrftoken;
        }).catch(() => {
            return ""
            });
    }
    async login(username: string, password: string, csrf: boolean = false): Promise<boolean | undefined> {
        if (csrf) {
            axios.defaults.headers["X-CSRFToken"] = await Authentication.getCsrf();

        }
        const code = await axios.post(`${URL_ORIGIN}/api/login`, {username, password}, {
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
        await axios.get(`${URL_ORIGIN}/api/logout`);
        this.context.setAuthenticated(false);
    }
}
