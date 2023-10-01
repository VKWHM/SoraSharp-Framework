import React, {memo, useContext, useEffect, useMemo, useRef, useState} from "react";
import {darkModeContext} from "../DarkModeToggle";
import {Typography} from "@material-tailwind/react";
import {Message, socketContext} from "../../../pages/Controll";

export enum Levels {
    DEBUG = 10,
    INFO = 20,
    WARNING = 30,
    ERROR = 40,
    CRITICAL = 50,
}


type Props = {
    logs: Set<{
        message: string,
        level: Levels
    }>
}


export default function Logs() {
    const {darkMode} = useContext(darkModeContext);
    const {socket} = useContext(socketContext);
    const [logs, setLogs] = useState<Set<{ message: string, level: Levels }>>(new Set())
    const ref = useRef<HTMLDivElement>(null);
    const logColors = darkMode ? {
        10: "text-gray-500",
        20: "text-blue-600",
        30: "text-yellow-700",
        40: "text-deep-orange-700",
        50: "text-red-800",
    } : {
        10: "text-gray-700",
        20: "text-blue-700",
        30: "text-yellow-900",
        40: "text-deep-orange-700",
        50: "text-red-800",
    }
    const logs_ = [...logs];
    useEffect(() => {
        if (ref.current!.scrollHeight - ref.current!.scrollTop - 100 <= ref.current!.clientHeight) {
            ref.current!.scrollTop = ref.current!.scrollHeight;
        }
    });
    useEffect(() => {
        if (socket !== null) {
            socket.addEventListener("message", (event: MessageEvent) => {
                const message: Message = JSON.parse(event.data);
                if (message.type === "log") {
                    setLogs(prev => new Set([...prev, message.payload]))
                }
            });
        }
    }, [socket]);
    return useMemo(() => (
        <div ref={ref}
             className={`${darkMode ? "bg-gray-900" : "bg-gray-200"} h-full w-full rounded-lg p-2 overflow-scroll`}>
            <Typography variant="h6" {...!darkMode && {color: "blue-gray"}}
                        className={`dark:text-gray-300`}>
                Logs
            </Typography>
            <hr className={'my-1'}/>
            {logs_.map((log, index) => (
                <div key={log.message + index} className={`flex ${darkMode ? "even:bg-gray-900" : "even:bg-gray-300/50"}`}>
                    <span
                        className={'mr-2 pr-2 border-r-2 border-r-gray-500'}>{String(index + 1).padStart(3, '0')}</span>
                    <span key={`log_item_${index}`} className={`${logColors[log.level]} text-sm`}>
                        {`${log.message}`}
                    </span>
                </div>
            ))}
        </div>
    ), [socket, logs, darkMode]);
};