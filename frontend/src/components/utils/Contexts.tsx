import React, {createContext} from "react";
import {ISUser} from "$/types/Serializers.ts";
import ReactGridLayout from "react-grid-layout";

type DarkModeContext = {
    darkMode: boolean,
    setDarkMode: ((arg: boolean) => void)
}

export const darkModeContext = createContext<DarkModeContext>({
    darkMode: false,
    setDarkMode: () => {return},
});


export type AuthContext = {
    authenticated: boolean
    setAuthenticated: React.Dispatch<React.SetStateAction<boolean>>
}
export const authContext = createContext<AuthContext>({
    authenticated: false,
    setAuthenticated: () => {}
});

// export type AlertContext = (text: string, color?: "blue" | "green" | "amber") => void;
// export const alertContext = createContext<AlertContext>(() => {
// });
export type AlertType = {
    timeout?: number,
    timestampId: number,
    content: string | React.ReactNode,
    color: "blue" | "green" | "amber" | "red"
}[];
export interface AlertContext<T> {
    info: (text: T) => void,
    success: (text: T) => void,
    warning: (text: T) => void,
    error: (text: T) => void,
    alerts: AlertType,
    setAlerts?: React.Dispatch<React.SetStateAction<AlertType>>
}
export const alertContext = createContext<AlertContext<string | React.ReactNode>>({
    info: () => {},
    success: () => {},
    warning: () => {},
    error: () => {},
    alerts: [],
});
export const selfContext = createContext<ISUser | undefined>(undefined);

export type SocketContext = {
    socket: WebSocket | null,
}
export const socketContext = createContext<SocketContext>({socket: null})

export type LayoutContext = {
    layouts: any,
    addLayout: (name: string, layout: ReactGridLayout.Layout) => void,
    removeLayout: (name: string) => void,
}
export const layoutContext = createContext<LayoutContext>({
    layouts: {},
    addLayout: () => {},
    removeLayout: () => {},
});

export default {
    layoutContext,
    darkModeContext,
    alertContext,
    selfContext,
    authContext,
    socketContext,
}