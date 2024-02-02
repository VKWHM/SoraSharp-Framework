import {useContext, useEffect, useMemo, useRef, useState} from "react";
import {IconButton, Tab, Tabs, TabsHeader, Tooltip, Typography} from "@material-tailwind/react";
import {Message} from "$/pages/Control.tsx";
import {darkModeContext, socketContext} from "$/components/utils/Contexts.tsx";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faFloppyDisk, faTrashCan} from "@fortawesome/free-solid-svg-icons";

export enum Levels {
    DEBUG = 10,
    INFO = 20,
    WARNING = 30,
    ERROR = 40,
    CRITICAL = 50,
}

export default function Logs() {
    const {darkMode} = useContext(darkModeContext);
    const {socket} = useContext(socketContext);
    const [logs, setLogs] = useState<Set<{ message: string, level: Levels }>>(new Set())
    const [level, setLevel] = useState<Levels>(Levels.INFO)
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
    const logs_ = [...logs].filter(log => log.level >= level);
    useEffect(() => {
        if (ref.current!.scrollHeight - ref.current!.scrollTop - 100 <= ref.current!.clientHeight) {
            ref.current!.scrollTop = ref.current!.scrollHeight;
        }
    }, [logs]);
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
        <div
             className={`${darkMode ? "bg-gray-900" : "bg-gray-200"} h-full w-full rounded-lg p-2`}>
            <div className={'flex justify-between items-center gap-3'}>
                <Typography placeholder={undefined} variant="h5" {...!darkMode && {color: "blue-gray"}}
                            className={`dark:text-gray-300`}>
                    Logs
                </Typography>
                <div className={'flex gap-1 items-center'}>
                    <Tabs value="20" className="w-full md:w-max">
                        <TabsHeader placeholder={undefined}
                            className="bg-gray-300 dark:bg-blue-gray-900 p-[2px] text-xs"
                            indicatorProps={{
                                className:
                                    "dark:bg-d-quaternary bg-blue-gray-100",
                            }}
                        >
                            {[
                                {label: "DEBUG", value: Levels.DEBUG.toString()},
                                {label: "INFO", value: Levels.INFO.toString()},
                                {label: "WARNING", value: Levels.WARNING.toString()},
                                {label: "ERROR", value: Levels.ERROR.toString()},
                                {label: "CRITICAL", value: Levels.CRITICAL.toString()},
                            ].map(({label, value}) => (
                                <Tab placeholder={undefined} key={value} value={value} id={value} className={'dark:text-gray-200 text-sm'}
                                     onClick={(event) => {
                                         if (event.currentTarget.id !== undefined) {
                                             console.log(event.currentTarget.id)
                                                setLevel(parseInt(event.currentTarget.id));
                                            }
                                     }}>
                                    &nbsp;&nbsp;{label}&nbsp;&nbsp;
                                </Tab>
                            ))}
                        </TabsHeader>
                    </Tabs>
                    <Tooltip content={`Save`}>
                        <IconButton placeholder={undefined}
                            onClick={() => {
                                if (logs.size === 0) return;
                                const a = document.createElement("a");
                                const file = new Blob([[...logs].map(log => `${log.message}\n`).join("")], {type: "text/plain"});
                                a.href = URL.createObjectURL(file);
                                a.download = `logs_${new Date().toISOString()}.txt`;
                                a.click();
                            }}
                            className={`shadow dark:bg-d-quaternary/70`}
                            size={"sm"} {...!darkMode && {variant: "text"}}>
                            <FontAwesomeIcon
                                className={`text-gray-800 font-semibold dark:text-gray-400`}
                                icon={faFloppyDisk}/>
                        </IconButton>
                    </Tooltip>
                    <Tooltip content={`Reset`}>
                        <IconButton placeholder={undefined}
                            onClick={() => {
                                setLogs(new Set());
                            }}
                            className={`shadow dark:bg-d-quaternary/70`}
                            size={"sm"} {...!darkMode && {variant: "text"}}>
                            <FontAwesomeIcon
                                className={`text-gray-800 font-semibold dark:text-gray-400`}
                                icon={faTrashCan}/>
                        </IconButton>
                    </Tooltip>
                </div>
            </div>
            <hr className={'my-1'}/>
            <div ref={ref} className={'overflow-scroll max-h-[calc(100%-35px)]'}>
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
        </div>
    ), [socket, logs, darkMode, level]);
};