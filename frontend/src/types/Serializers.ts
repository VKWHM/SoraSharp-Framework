export enum PTypes {
    MISSION_CONTROLLER = "mission_controller",
    CONTROL_HELPER = "control_helper",
    AI_ALGORITHM = "ai_algorithm",
}

export const enum ReadyStatus {
    NOT_CONNECTED = 0,
    NOT_READY,
    READY,
    ON_MISSION,
}

export interface ISUser {
    id: number,
    is_superuser: boolean,
    name: string,
    reset_password: boolean,
    password?: string,
    nick_name?: string,
    last_login: null | string,
}

export interface IUser extends ISUser {
    username: string,
    is_active: boolean,
}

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
    vehicle: VTypes,
    type: PTypes, // Members of PTypes
}

export interface IVehicleTypes {
    id: number,
    name: string,
}

export interface IVehicleInfo {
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

export enum VTypes {
    DRONE = 1,
}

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

export interface IMissionRequirements {
    [key: string]: {
        "type": "string" | "number" | "boolean" | "location_global_relative" | "gps_location",
        "required"?: boolean,
        "description": string,
        "name": string,
        "default"?: any,
        "value"?: any,
    },
}

export interface IReadiness {
    level: ReadyStatus,
    msg: string,
}
