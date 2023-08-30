export interface ISUser {
    id: number,
    is_superuser: boolean,
    name: string,
    nick_name?:string,
    password?: string,
    last_login: Date | string,
}

export interface IUser extends ISUser {
    username: string,
    is_active: boolean,
}

export const PTypes = {
    DRONE_MISSION_CONTROLLER: "drone_mission_controller",
    DRONE_PLUGIN: "drone_plugin",
    AI_ALGORITHM: "ai_algorithm",
} as const;

export interface IPInfo {
    name: string,
    author: string,
    version: string,
    description: string,
}

export interface IPlugin {
    id: number,
    app_name: string,
    is_enable: boolean,
    information: IPInfo,
    type: "drone_mission_controller" | "drone_plugin" | "ai_algorithm", // Members of PTypes
}
