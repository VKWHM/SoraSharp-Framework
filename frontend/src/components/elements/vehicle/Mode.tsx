import {memo, useContext, useEffect, useState} from "react";
import {Button, MenuHandler, MenuItem, MenuList, Menu, Typography} from "@material-tailwind/react";
import {useRequest} from "$/components/utils/Hooks";
import {darkModeContext, socketContext} from "$/components/utils/Contexts";
import {useParams} from "react-router-dom";

export default memo(function Mode({connected}: { connected: boolean}) {
    const {id} = useParams();
    const {darkMode} = useContext(darkModeContext);
    const request = useRequest();
    const {socket} = useContext(socketContext)
    const [mode, setMode] = useState<string | undefined>(undefined);
    const [modes, setModes] = useState<string[] | undefined>(undefined);
    useEffect(() => {
        if (socket) {
            socket.addEventListener('message', (event) => {
                try {
                    const data = JSON.parse(event.data);
                    if (data.mode) {
                        setMode(data.mode);
                    }
                    if (!modes && data.modes) {
                        setModes(data.modes);
                    }
                } catch (e) {
                    console.error(e);
                }
            });
        }
    }, [socket]);

    const changeMode = async (mode: string) => {
        await request.post(`/api/vehicles/${id}/command`, {
            command: "change_mode",
            mode
        }).catch(error => console.log(error.message))
    }
    return (
        <Menu>
            <MenuHandler>
                <Button
                    placeholder={undefined}
                    disabled={!mode || !modes || !connected}
                    variant={'gradient'}
                    color={darkMode ? 'teal' : 'green'}
                    size={'sm'}
                >
                    {mode && connected ? mode : "Mode"}</Button>
            </MenuHandler>
            <MenuList placeholder={undefined} className={'max-h-56 dark:bg-d-secondary dark:border-d-secondary'}>
                {modes ? modes.map(m => (
                    <MenuItem placeholder={undefined} key={m}
                              onClick={() => changeMode(m)}
                              className={'hover:bg-gray-300 focus:bg-gray-300 dark:hover:bg-blue-gray-300 dark:hover:text-white dark:focus:bg-blue-gray-300 dark:focus:text-white'}>
                        <Typography placeholder={undefined} color={`${darkMode ? "white" : "blue-gray"}`}
                                    variant={'small'}
                                    className="font-medium">
                            {m}
                        </Typography>
                    </MenuItem>
                )) : (
                    <MenuItem placeholder={undefined} key={"loading"}
                              className={'hover:bg-gray-300 focus:bg-gray-300 dark:hover:bg-blue-gray-300 dark:hover:text-white dark:focus:bg-blue-gray-300 dark:focus:text-white'}>
                        <Typography placeholder={undefined} color={`${darkMode ? "white" : "blue-gray"}`}
                                    variant={'small'}
                                    className="font-medium">
                            Loading...
                        </Typography>
                    </MenuItem>
                )}
            </MenuList>
        </Menu>
    );
})