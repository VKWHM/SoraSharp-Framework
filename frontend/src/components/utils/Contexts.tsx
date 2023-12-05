import React, {createContext} from "react";
import {ISUser} from "../../types/Serializers";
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
    setAuthenticated: auth => {}
});

export const alertContext = createContext((text: string, color: undefined | "blue" | "green" | "amber" = undefined) => {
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
    addLayout: (name: string, layout: ReactGridLayout.Layout) => {},
    removeLayout: (name: string) => {},
});

export default {
    layoutContext,
    darkModeContext,
    alertContext,
    selfContext,
    authContext,
    socketContext,
}