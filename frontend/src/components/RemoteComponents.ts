import {
    createUseRemoteComponent,
    createRequires, createRemoteComponent,
} from "@paciolan/remote-component";
import React from "react";
import {useRequest} from "./Hooks";

export const requires = createRequires(() => ({
    react: React
}));

export const RemoteComponent = createRemoteComponent({ requires });
export const useRemoteComponent = createUseRemoteComponent({ requires });
