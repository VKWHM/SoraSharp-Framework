import {IPlugin, ISUser, IUser} from "../types/Serializers";
import axios from "axios";
import React, {useContext, useEffect, useState} from "react";
import {authContext, Authentication} from "../authentication";

export function useRequest() {
    const {authenticated, setAuthenticated} = useContext(authContext);
    const request = axios.create();
    request.interceptors.request.use(async (config) => {
        config.url = `${window.location.protocol}//${window.location.hostname}:8000${config.url}`;
        if (authenticated) {
            config.headers["X-CSRFToken"] = await Authentication.getCsrf();
        }
        return config;
    });
    request.interceptors.response.use(response => response, error => {
        if (error.response) {
            if (error.response.status === 403) {
                setAuthenticated(false);
            }
        }
        return Promise.reject(error);
    });
    return request
}
export function usePlugins(): [IPlugin[] | undefined, React.Dispatch<React.SetStateAction<IPlugin[] | undefined>>] {
    const request = useRequest();
    const [plugins, setPlugins] = useState<IPlugin[]>();
    useEffect(() => {
        request.get<IPlugin[]>(`/api/plugins`,)
            .then(response => {
                setPlugins(response.data);
            }).catch(error => console.log(error.message))
    }, []);
    return [plugins, setPlugins];
}

export function useSelfUser(): [ISUser | undefined, React.Dispatch<React.SetStateAction<ISUser | undefined>>] {
    const request = useRequest();
    const [self, setSelf] = useState<ISUser>();
    useEffect(() => {
        request.get<ISUser>(`/api/users/self`)
            .then(response => {
                response.data.last_login = new Date(response.data.last_login);
                setSelf(response.data);
            }).catch(error => console.log(error.message));
    }, []);
    return [self, setSelf];
}

export function useUsers(): [IUser[] | undefined, React.Dispatch<React.SetStateAction<IUser[] | undefined>>] {
    const request = useRequest();
    const [users, setUsers] = useState<IUser[]>();
    useEffect(() => {
        request.get<IUser[]>(`/api/users`)
            .then(response => {
                for (const user of response.data) {
                    user.last_login = new Date(user.last_login);
                }
                setUsers(response.data);
            }).catch(error => console.log(error.message))
    }, []);
    return [users, setUsers];
}