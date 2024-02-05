import {alertContext, AlertType} from "$/components/utils/Contexts.tsx";
import {Alert} from "@material-tailwind/react";
import {useContext, useState} from "react";


type Props = {
    children: React.ReactNode;
}
export const AlertProvider: React.FC<Props> = (props) => {
    const [alerts, setAlerts] = useState<AlertType>([]); // @ts-ignore
    const info = (text: string | React.ReactNode) => setAlerts(prev => {
        return [...prev, {timestampId: Date.now(), content: text, color: "blue"}];
    });
    const success = (text: string | React.ReactNode) => setAlerts(prev => {
        return [...prev, {timestampId: Date.now(), content: text, color: "green"}];
    });
    const error = (text: string | React.ReactNode) => setAlerts(prev => {
        return [...prev, {timestampId: Date.now(), content: text, color: "red"}];
    });
    const warning = (text: string | React.ReactNode) => setAlerts(prev => {
        return [...prev, {timestampId: Date.now(), content: text, color: "amber"}];
    });
    return (
        <alertContext.Provider value={{info, success, error, warning, alerts, setAlerts}}>
            {props.children}
        </alertContext.Provider>
    );
}
export const AlertsBar: React.FC = () => {
    const {alerts, setAlerts} = useContext(alertContext);
    const autoClose = (id: number) => {
        return setTimeout(() => {
            setAlerts!(prev => {
                return prev.filter(alert => alert.timestampId !== id);
            });
        }, 5000);
    }
    const close = (id: number, timeout: number) => {
        clearTimeout(timeout);
        setAlerts!(prev => {
            return prev.filter(a => a.timestampId !== id);
        });
    }
    alerts.slice(0, 5).forEach(alert => alert.timeout = autoClose(alert.timestampId));
    const [a1, a2, a3, a4, a5] = alerts;
    return (
        <div className={'absolute z-50 top-[10%] left-[1%] flex flex-col gap-1'}>
            <Alert
                open={a1 !== undefined}
                color={a1?.color}
                onClose={() => close(a1?.timestampId, a1?.timeout!)}
                className={`max-w-md !w-fit`}
            >
                {a1?.content}
            </Alert>
            <Alert
                open={a2 !== undefined}
                color={a2?.color}
                onClose={() => close(a2?.timestampId, a2?.timeout!)}
                className={`max-w-md !w-fit`}
            >
                {a2?.content}
            </Alert>
            <Alert
                open={a3 !== undefined}
                color={a3?.color}
                onClose={() => close(a3?.timestampId, a3?.timeout!)}
                className={`max-w-md !w-fit`}
            >
                {a3?.content}
            </Alert>
            <Alert
                open={a4 !== undefined}
                color={a4?.color}
                onClose={() => close(a4?.timestampId, a4?.timeout!)}
                className={`max-w-md !w-fit`}
            >
                {a4?.content}
            </Alert>
            <Alert
                open={a5 !== undefined}
                color={a5?.color}
                onClose={() => close(a5?.timestampId, a5?.timeout!)}
                className={`max-w-md !w-fit`}
            >
                {a5?.content}
            </Alert>
        </div>
    )
}