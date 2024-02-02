import React, {useContext, useState} from "react";
import {darkModeContext} from "$/components/utils/Contexts.tsx";
import {Button, Card, CardFooter, CardHeader, Dialog, DialogBody, Typography} from "@material-tailwind/react";

type ConfirmProps = {
    handleClick: () => void,
    state: {
        open: boolean,
        setOpen: React.Dispatch<React.SetStateAction<boolean>>,
    },
    children?: React.ReactNode,
}

export default function DeletionConfirm({handleClick, state: {open, setOpen}, children}: ConfirmProps) {
    const {darkMode} = useContext(darkModeContext);
    const [loading, setLoading] = useState<boolean>(false);
    const handleOpen = () => setOpen(!open)
    const handle = async () => {
        setLoading(true);
        await handleClick();
        setLoading(false);
        handleOpen();
    };
    return (
        <Dialog placeholder={undefined}
                size="sm"
                open={open}
                handler={handleOpen}
                className="bg-transparent shadow-none"
        >
            <Card placeholder={undefined} className="mx-auto w-full dark:bg-d-secondary">
                <CardHeader placeholder={undefined}
                            variant="gradient"
                            {...!darkMode && {color: "red"}}
                            className="mb-4 grid h-24 place-items-center dark:bg-red-800/90"
                >
                    <Typography placeholder={undefined} variant="h4" color="white">
                        Deletion Confirm
                    </Typography>
                </CardHeader>
                <DialogBody placeholder={undefined} divider
                            className={'text-center dark:border-blue-gray-600 dark:text-white'}>
                    {children}
                </DialogBody>
                <CardFooter placeholder={undefined} className="pt-3">
                    <Button placeholder={undefined} onClick={handle} {...!darkMode && {variant: "gradient"}} fullWidth
                            className={`flex justify-center items-center gap-3 dark:bg-d-quaternary/70`}
                            disabled={loading}> {!loading ? "Delete" : (
                        <>
                            Loading <svg className="animate-spin  h-4 w-4 text-white"
                                         xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor"
                                    strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor"
                                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        </>
                    )}
                    </Button>
                </CardFooter>
            </Card>
        </Dialog>
    );
}