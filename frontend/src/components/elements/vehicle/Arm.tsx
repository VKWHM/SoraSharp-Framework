import React, {memo, useContext} from "react";
import {darkModeContext} from "../DarkModeToggle";
import {Button} from "@material-tailwind/react";
import {useRequest} from "../../Hooks";
import {ReadyStatus} from "../../../pages/Controll";
import {useParams} from "react-router-dom";

type Props = {
    armed: boolean | undefined,
    ready_state: ReadyStatus,
}
export default memo(function Mode({armed, ready_state}: Props) {
    const {id} = useParams();
    const {darkMode} = useContext(darkModeContext);
    const request = useRequest();
    const arm = async () => {
        if (armed) {
            return
        }
        await request.post(`/api/vehicles/${id}/command`, {command: "arm"})
    }
    return (
        <Button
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