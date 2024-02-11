import {memo, useContext, useEffect, useState} from "react";
import {Button} from "@material-tailwind/react";
import {useRequest} from "$/components/utils/Hooks.tsx";
import {useParams} from "react-router-dom";
import {socketContext} from "$/components/utils/Contexts.tsx";

export default memo(function Arm({isReady}: { isReady: boolean }) {
    const {id} = useParams();
    const request = useRequest();
    const {socket} = useContext(socketContext)
    const [armed, setArmed] = useState<boolean | undefined>(undefined);
    useEffect(() => {
        if (socket) {
            socket.addEventListener('message', (event) => {
                try {
                    const data = JSON.parse(event.data);
                    if (data.armed !== undefined) {
                        setArmed(data.armed);
                    }
                } catch (e) {
                    console.error(e);
                }
            });
        }
    }, [socket]);

    const arm = async () => {
        if (armed) {
            return
        }
        await request.post(`/api/vehicles/${id}/command`, {command: "arm"}).catch(error => console.log(error))
    }
    return (
        <Button placeholder={undefined}
                disabled={!isReady}
                variant={'gradient'}
                color={!armed ? 'deep-orange' : 'orange'}
                size={'sm'}
                onClick={arm}
        >
            {armed ? "Armed" : "Disarmed"}
        </Button>
    );
})