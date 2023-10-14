import {
    createUseRemoteComponent,
    createRequires, createRemoteComponent,
} from "@paciolan/remote-component";
import React from "react";
import Hooks from "./utils/Hooks"
import Contexts from "./utils/Contexts"

export const requires = createRequires(() => ({
    react: React,
    sorasharp: {
        Hooks,
        Contexts,
    }
}));

export const RemoteComponent = createRemoteComponent({ requires });
export const useRemoteComponent = createUseRemoteComponent({ requires });
