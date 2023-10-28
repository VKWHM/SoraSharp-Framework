import React from "react";

interface BaseSerializerType {
    id: number

    [key: string]: any,
}

export default abstract class BaseSerializer<Serializer extends BaseSerializerType> {
    abstract readonly map: {
        _is: string | string[],
        _type: string,
    }

    protected _is: null | boolean | { [key: string]: boolean } = null;
    protected _type: null | unknown = null;
    protected _in: null | Object = null;

    public constructor(public state: Serializer[] | undefined, protected setState: React.Dispatch<React.SetStateAction<Serializer[] | undefined>>) {
    }

    public is(action: boolean | { [key: string]: boolean }): this {
        if (typeof action === "object" && typeof this._is === "object") {
            this._is = Object.assign({}, this._is, action);
        } else if (typeof action === "object" && this._is === null) {
            this._is = action;
        } else {
            this._is = action;
        }
        return this;
    }

    public type<T>(type: T): this {
        this._type = type;
        return this;
    }

    public in(object: Object): this {
        this._in = object;
        return this
    }


    protected reset(): void {
        this._in = null;
        this._type = null;
        this._is = null;
    }

    protected search(): Serializer[] {
        if (!this.state) return [];
        let state = this.state;
        if (this._is !== null) {
            if (typeof this._is === "object") {
                for (const key of this.map._is) {
                    // @ts-ignore
                    state = state.filter((object) => object[key] === this._is![key]);
                }
            } else {
                state = state.filter((object) => object[this.map._is as string] === this._is as boolean);
            }
        }
        if (this._type !== null) {
            state = state.filter((object) => object[this.map._type] === this._type);
        }
        if (this._in !== null) {
            state = state.filter((object) => {
                for (const [key, value] of Object.entries(this._in!)) {
                    if (object[key] !== value) {
                        return false;
                    }
                }
                return true;
            });
        }
        return state;
    }

    public do(): Serializer[] {
        const objects = this.search();
        this.reset();
        return objects;
    }

    public length(): number {
        return this.search().length;
    }

    public create(data: Serializer[]): this {
        this.setState(data);
        return this;
    }

    public get(id: number): Serializer | undefined {
        if (!this.state) return undefined;
        return this.state.find((object) => object.id === id);
    }

    public update(data: Serializer) {
        if (!this.state) return undefined;
        this.setState(this.state.map((object) => {
            if (object.id === data.id) {
                return Object.assign(object, data);
            }
            return object;
        }));
        return this;
    }

    public add(data: Serializer): this {
        if (!this.state) this.setState([data]);
        else this.setState([...this.state, data]);
        return this;
    }

    public delete(id: number): this {
        if (!this.state) return this;
        this.setState(this.state.filter((item) => item.id !== id));
        return this;
    }

}
