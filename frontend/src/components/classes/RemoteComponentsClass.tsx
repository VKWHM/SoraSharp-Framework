import React, {JSX, useEffect, useState} from "react";
import ReactGridLayout from "react-grid-layout";
import {IVehicleInfo, PTypes} from "$/types/Serializers.ts";
import {usePlugins} from "$/components/utils/Hooks.tsx";
import {RemoteComponent} from "$/components/RemoteComponents.ts";
import {URL_ORIGIN} from "$/components/utils/Url.ts";

export class RemoteComponentsClass {
    constructor(public components: RemoteComponentClass[], public setComponents: React.Dispatch<React.SetStateAction<RemoteComponentClass[]>>) {
        this.components = components.sort((a, b) => {
            if (a.app_name < b.app_name) {
                return -1;
            }
            if (a.app_name > b.app_name) {
                return 1;
            }
            return 0;
        })
        for (const component of this.components) {
            component.main = this;
        }
    }

    is(status: boolean): RemoteComponentClass[] {
        return this.components.filter(component => component.status === status);
    }

}

export class RemoteComponentClass {
    public main?: RemoteComponentsClass;
    public status: boolean = true;
    constructor(public name: string, public app_name: string, public component: JSX.Element, public layout?: ReactGridLayout.Layout) {
    }

    public set(to: boolean): void {
        if (this.main) {
            this.status = to;
            this.main.setComponents(prev => {
                return [...prev.filter(c => c.app_name === this.app_name ? this : c)]
            })
        }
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
                        url={`${URL_ORIGIN}/api/plugins/${app_name}/js`}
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
    return new RemoteComponentsClass(objects, setObjects);
}