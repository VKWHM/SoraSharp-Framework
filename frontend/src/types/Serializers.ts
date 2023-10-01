
export interface ISUser {
    id: number,
    is_superuser: boolean,
    name: string,
    nick_name?:string,
    password?: string,
    last_login: null | string,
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

export interface IVehicleTypes {
    id: number,
    name: string,
}
export interface IVehicle {
    id: number,
    name: string,
    type: number,
    connection_endpoint: string,
    connection_baudrate: number,
    use_camera: boolean,
    use_servo: boolean,
    servo_pins: number[],
    camera_endpoint: string,
    last_takeoff: null | string,
}

export const VTypes = {
    1: "Drone",
} as const;

export interface IBattery {
    voltage: number,
    current: number,
    level: number,
    capacity: number | undefined,
}

export interface ILocation {
    lat: number
    lon: number
    alt: number
}

export interface IGPS {
    eph: number,
    epv: number,
    fix_type: number
    satellites_visible: number
}

export interface IAttitude {
    pitch: number
    yaw: number
    roll: number
}

export interface IVehicleStatus {
    battery?: IBattery,
    location?: ILocation,
    gps_0?: IGPS,
    attitude?: IAttitude,
    mode?: string,
    armed?: boolean,
    airspeed?: number,
    heading?: number,
}

export interface IMission {
    mission_plugin_id?: number,
    mission_plugin_name?: string,
    started?: boolean,
    total_steps?: number,
    current_step?: number,
    step_info?: string,
    takeoff_alt?: number,
}