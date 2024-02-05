import {IPlugin, ISUser, IUser, IVehicleInfo} from "$/types/Serializers.ts";
import axios from "axios";
import React, {useContext, useEffect, useState} from "react";
import {Authentication} from "$/components/utils/Authentication.tsx";
import {alertContext, authContext} from "$/components/utils/Contexts.tsx";
import PluginsSerializer from "$/components/classes/PluginsSerializer";
import UsersSerializer from "$/components/classes/UsersSerializer";
import VehiclesSerializer from "$/components/classes/VehiclesSerializer";
import {URL_ORIGIN, HOST} from "$/components/utils/Url.ts";

export function useWebsocket(path: string): [WebSocket | null, () => void, React.Dispatch<React.SetStateAction<WebSocket | null>>] {
    const [socket, setSocket] = useState<WebSocket | null>(null);
    const [refresh, setRefresh] = useState<number>(0);

    useEffect(() => {
        const newSocket = new WebSocket(`ws://${HOST}${path}`);
        newSocket.addEventListener('open', () => {
            setSocket(newSocket);
        });

        newSocket.addEventListener('close', () => {
            setSocket(null);
        });


        return () => {
            newSocket.close();
        };
    }, [refresh]);

    return [socket, () => setRefresh(prev => prev + 1), setSocket];
}

export function useRequest() {
    const {authenticated, setAuthenticated} = useContext(authContext);
    const request = axios.create();
    const {error: alertError} = useContext(alertContext);
    request.interceptors.request.use(async (config) => {
        config.url = `${URL_ORIGIN}${config.url}`;
        if (authenticated && config.method !== "get") {
            config.headers["X-CSRFToken"] = await Authentication.getCsrf();
        }
        return config;
    });
    // TODO: Handle Message
    request.interceptors.response.use(response => response, error => {
        if (error.response) {
            switch (error.response.status) {
                case 403:
                    alertError(`Error 403: Please login to access again.`);
                    setAuthenticated(false);
                    break;
                case 404:
                case 451:
                    alertError(`Error ${error.response.status}: ${error.response.data instanceof Array ? error.response.data.join(", ") : error.response.data.detail || error.response.data.type || "Unknown Error"}`);
                    break;
                case 500:
                    alertError(`Error 500: Internal Server Error`);
                    break;

            }
        }
        return Promise.reject(error);
    });
    return request
}

export function usePlugins(): PluginsSerializer {
    const request = useRequest();
    const [plugins, setPlugins] = useState<IPlugin[]>()
    useEffect(() => {
        request.get<IPlugin[]>(`/api/plugins`,)
            .then(response => {
                setPlugins(response.data);
            }).catch(error => console.log(error.message))
    }, []);
    return new PluginsSerializer(plugins, setPlugins);
}

export function useSelfUser(): [ISUser | undefined, React.Dispatch<React.SetStateAction<ISUser | undefined>>] {
    const request = useRequest();
    const [self, setSelf] = useState<ISUser>();
    useEffect(() => {
        request.get<ISUser>(`/api/users/self`)
            .then(response => {
                setSelf(response.data);
            }).catch(error => console.log(error.message));
    }, []);
    return [self, setSelf];
}

export function useUsers(): UsersSerializer {
    const request = useRequest();
    const [users, setUsers] = useState<IUser[]>();
    useEffect(() => {
        request.get<IUser[]>(`/api/users`)
            .then(response => {
                setUsers(response.data);
            }).catch(error => console.log(error.message))
    }, []);
    return new UsersSerializer(users, setUsers);
}

export function useVehicles(): VehiclesSerializer {
    const request = useRequest();
    const [vehicles, setVehicles] = useState<IVehicleInfo[]>();
    useEffect(() => {
        request.get<IVehicleInfo[]>(`/api/vehicles`)
            .then(response => {
                setVehicles(response.data);
            }).catch(error => console.log(error.message))
    }, []);
    return new VehiclesSerializer(vehicles, setVehicles);
}

export function useVehicle(id: number): [IVehicleInfo | undefined, React.Dispatch<React.SetStateAction<IVehicleInfo | undefined>>] {
    const request = useRequest();
    const [vehicle, setVehicle] = useState<IVehicleInfo>();
    useEffect(() => {
        request.get<IVehicleInfo>(`/api/vehicles/${id}`)
            .then(response => {
                setVehicle(response.data);
            }).catch(error => console.log(error.message))
    }, []);
    return [vehicle, setVehicle];
}

export default {
    useVehicle,
    useWebsocket,
    useUsers,
    useSelfUser,
    useVehicles,
    useRequest,
}