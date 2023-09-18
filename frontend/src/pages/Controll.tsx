import {useParams} from "react-router-dom";
import {usePlugins, useVehicle, useWebsocket} from "../components/Hooks";
import {IVehicleStatus} from "../types/Serializers";
import React, {useEffect, useReducer} from "react";
import {useRemoteComponent} from "../components/RemoteComponents";
import {ResponsiveGrid} from "../components/elements/ResponsiveGrid";


type Action = {
    type: "status" | "modes" | "log",
    payload: any,
}

interface IVehicle {
    connected: boolean,
    status?: IVehicleStatus,
    modes?: string[],
}

function reducer(state: IVehicle, action: Action): IVehicle {
    switch (action.type) {
        case "status":
            return {...state, status: Object.assign({}, state.status, action.payload)}
        case "modes":
            return {...state, modes: action.payload}
        case "log":
            console.log(action.payload.msg)
        default:
            return state
    }
}

const initialStatus: IVehicle = {
    connected: false,
}
export default function Controll() {
    const {id} = useParams();
    const [socket, reconnect] = useWebsocket(`/ws/vehicles/${id}/status`);
    const [info] = useVehicle(Number(id));
    const [plugins] = usePlugins();
    const [vehicle, dispatch] = useReducer(reducer, initialStatus);
    const [loading, err, Component] = useRemoteComponent(`${window.location.protocol}//${window.location.hostname}:8000/static/frontend/js/main.js`);

  const breakpoints = { lg: 1200, md: 996, sm: 768, xs: 480 };
  const cols = { lg: 8, md: 6, sm: 4, xs: 3 };
  const rowHeight = { lg: 120, md: 100, sm: 80, xs: 60 };
  console.log(window.innerWidth)

    useEffect(() => {
        if (socket !== null) {
            socket.addEventListener("message", (event) => {
                dispatch(JSON.parse(event.data));
            })
        }
    }, [socket]);
    return (
        <div className={`m-3`}>
            {/*{(!loading && !err) && <Component />}*/}
            <h1>Vehicle Controller Page</h1>
            <h2>{info?.name}</h2>
            <ResponsiveGrid breakpoints={breakpoints} cols={cols} rowHeight={rowHeight}>
                <span>hello</span>
                <span>world</span>
                <span>this</span>
                <span>is</span>
                <span>responsive</span>
                <span>grid</span>
            </ResponsiveGrid>
      {/*<GridLayout*/}
      {/*  className="layout"*/}
      {/*  layout={layout}*/}
      {/*  cols={cols[currentBreakpoint]}*/}
      {/*  rowHeight={rowHeight[currentBreakpoint]}*/}
      {/*  width={window.innerWidth}*/}
      {/*  resizeHandles={['se']} // Allow resizing from the bottom-right corner*/}
      {/*>*/}
      {/*          <Card*/}
      {/*              className={`w-full row-span-4 dark:bg-d-secondary ${!socket && "opacity-60 cursor-progress"} shadow-[2px_2px_30px_#c9c9c9] dark:shadow-[2px_2px_30px_rgba(0,0,0,0.75)]`}>*/}
      {/*              <div>*/}
      {/*                  <ul>*/}
      {/*                      <li>Motors: {vehicle.status?.armed ? "Arm" : "Disarm"}</li>*/}
      {/*                      <li>Mode: {vehicle.status?.mode}</li>*/}
      {/*                      <li>Location Alt: {vehicle.status?.location?.alt}</li>*/}
      {/*                      <li>Location Lat: {vehicle.status?.location?.lat}</li>*/}
      {/*                      <li>Location Lon: {vehicle.status?.location?.lon}</li>*/}
      {/*                      <li>Airspeed: {vehicle.status?.airspeed}</li>*/}
      {/*                      <li>Heading: {vehicle.status?.heading}</li>*/}
      {/*                      <li>GPS: {`${vehicle.status?.gps_0?.epv}, ${vehicle.status?.gps_0?.eph}, ${vehicle.status?.gps_0?.fix_type}, ${vehicle.status?.gps_0?.satellites_visible}`}</li>*/}
      {/*                      <li>Battery Voltage: {vehicle.status?.battery?.voltage}</li>*/}
      {/*                      <li>Battery Current: {vehicle.status?.battery?.current}</li>*/}
      {/*                      <li>Attitude pitch: {vehicle.status?.attitude?.pitch}</li>*/}
      {/*                      <li>Attitude yaw: {vehicle.status?.attitude?.yaw}</li>*/}
      {/*                      <li>Attitude roll: {vehicle.status?.attitude?.roll}</li>*/}
      {/*                  </ul>*/}
      {/*              </div>*/}

      {/*          </Card>*/}
      {/*          <Card*/}
      {/*              key={'b'}*/}
      {/*              className={`w-full row-span-4 dark:bg-d-secondary ${!socket && "opacity-60 cursor-progress"} shadow-[2px_2px_30px_#c9c9c9] dark:shadow-[2px_2px_30px_rgba(0,0,0,0.75)]`}>*/}
      {/*              <Button onClick={reconnect}>Reconnect</Button>*/}
      {/*              <Select disabled={socket === null} onChange={(value) => {*/}
      {/*                  if (value !== undefined) {*/}
      {/*                      socket?.send(JSON.stringify({*/}
      {/*                          type: "mode",*/}
      {/*                          payload: value,*/}
      {/*                      }))*/}
      {/*                  }*/}
      {/*              }}>*/}
      {/*                  {vehicle.modes !== undefined ? vehicle.modes.map((value_, index) => (*/}
      {/*                      <Option key={value_ + index} value={value_}>{value_}</Option>*/}
      {/*                  )) : (*/}
      {/*                      <Option disabled={true}>Loading...</Option>*/}
      {/*                  )}*/}
      {/*              </Select>*/}
      {/*              <Select disabled={socket === null} onChange={(value) => {*/}
      {/*                  if (value !== undefined) {*/}
      {/*                      socket?.send(JSON.stringify({*/}
      {/*                          type: "mission",*/}
      {/*                          payload: value,*/}
      {/*                      }))*/}
      {/*                  }*/}
      {/*              }}>*/}
      {/*                  {plugins !== undefined ? plugins.filter(plugin => plugin.type === PTypes.DRONE_MISSION_CONTROLLER && plugin.is_enable).map((plugin, index) => (*/}
      {/*                      <Option key={plugin.information.name + index}*/}
      {/*                              value={plugin.id.toString()}>{plugin.information.name}</Option>*/}
      {/*                  )) : (*/}
      {/*                      <Option disabled={true}>Loading...</Option>*/}
      {/*                  )}*/}
      {/*              </Select>*/}
      {/*          </Card>*/}
      {/*      <div key={'c'}>*/}
      {/*          Hello world*/}
      {/*      </div>*/}
      {/*      </GridLayout>*/}
        </div>

    )
}

