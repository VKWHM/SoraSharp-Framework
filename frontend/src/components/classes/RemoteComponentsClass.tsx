import React, {JSX, useEffect, useState} from "react";
import ReactGridLayout from "react-grid-layout";
import {IVehicleInfo, PTypes} from "../../types/Serializers";
import {usePlugins} from "../utils/Hooks";
import {RemoteComponent} from "../RemoteComponents";

export class RemoteComponentsClass {
    constructor(public components: RemoteComponentClass[]) {
        this.components = components.sort((a, b) => {
            if (a.app_name < b.app_name) {
                return -1;
            }
            if (a.app_name > b.app_name) {
                return 1;
            }
            return 0;
        })
    }

}

export class RemoteComponentClass {
    constructor(public name: string, public app_name: string, public component: JSX.Element, public layout?: ReactGridLayout.Layout) {
    }

}

export function useRCPlugins(vehicle?: IVehicleInfo): RemoteComponentsClass {
    const [objects, setObjects] = useState<RemoteComponentClass[]>([]);
    const plugins = usePlugins();
    useEffect(() => {
        if (plugins.state !== undefined && vehicle !== undefined) {
            setObjects(plugins
                .type(PTypes.CONTROL_HELPER)
                .is(true)
                .vehicle(vehicle.type)
                .do()
                .map(({app_name, information: {name}}) => {
                    const remoteElement: JSX.Element = <RemoteComponent
                        url={`${window.location.protocol}//${window.location.hostname}:8000/static/${app_name}/js/main.js`}
                        name={app_name}
                        key={app_name}
                        fallback={<div>Loading...</div>}
                        render={(ren) => {
                            if (ren.err) {
                                return (
                                    <div>
                                        Error: {ren.err.message}
                                    </div>
                                );
                            }
                            return <ren.Component/>;
                        }}
                    />;
                    return new RemoteComponentClass(
                        name,
                        app_name,
                        remoteElement,
                    );
                }));
        }

    }, [plugins.state, vehicle]);
    return new RemoteComponentsClass(objects);
}