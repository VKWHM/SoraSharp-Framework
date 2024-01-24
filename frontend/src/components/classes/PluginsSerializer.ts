import {IPlugin, VTypes} from "$/types/Serializers.ts";
import BaseSerializer from "$/components/classes/BaseSerializer";

export default class PluginsSerializer extends BaseSerializer<IPlugin> {
    protected _vehicle: null | VTypes = null;
    map = {
        _is: "is_enable",
        _type: "type",
    }

    public vehicle(vehicle: VTypes): this {
        this._vehicle = vehicle;
        return this;
    }

    protected override reset(): void {
        super.reset()
        this._vehicle = null;
    }

    protected search(): IPlugin[] {
        let plugins = super.search();
        if (this._vehicle !== null) {
            plugins = plugins.filter((plugin) => plugin.vehicle === this._vehicle);
        }
        return plugins;
    }
}