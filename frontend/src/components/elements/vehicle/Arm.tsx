import {memo} from "react";
import {Button} from "@material-tailwind/react";
import {useRequest} from "$/components/utils/Hooks.tsx";
import {ReadyStatus} from "$/pages/Control.tsx";
import {useParams} from "react-router-dom";

type Props = {
    armed: boolean | undefined,
    ready_state: ReadyStatus,
}
export default memo(function Mode({armed, ready_state}: Props) {
    const {id} = useParams();
    const request = useRequest();
    const arm = async () => {
        if (armed) {
            return
        }
        await request.post(`/api/vehicles/${id}/command`, {command: "arm"}).catch(error => console.log(error))
    }
    return (
        <Button placeholder={undefined}
                disabled={armed === undefined || ready_state !== ReadyStatus.READY}
                variant={'gradient'}
                color={!armed ? 'deep-orange' : 'orange'}
                size={'sm'}
                onClick={arm}
        >
            {armed ? "Armed" : "Disarmed"}
        </Button>
    );
})