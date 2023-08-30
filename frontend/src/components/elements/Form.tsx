import React, {useContext} from 'react';
import {FormProps} from "../../types/Elements";
import {Button} from "@material-tailwind/react";
import {darkModeContext} from "../DarkModeToggle";

interface Props extends FormProps {
    button_text: string;
    children: React.ReactNode;
    handler?: (event: React.ChangeEvent<HTMLFormElement>) => Promise<void> | void;
}

export default function Form({children, handler, button_text, ...props}: Props) {
    const {darkMode} = useContext(darkModeContext);
    const [loading, setLoading] = React.useState(false);
    const submitHandler = async (event: React.ChangeEvent<HTMLFormElement>) => {
        if (handler !== undefined) {
            event.preventDefault()
            if (!loading) {
                setLoading(true);
                await handler(event);
                setLoading(false);
            }
        }
    };
    return (
        <form className="mt-3 flex flex-col gap-4 py-1 px-2 w-full" onSubmit={submitHandler} {...props}>
            {children}
            <div className={`mt-1 ${loading && "opacity-50"}`}>
                <Button type="submit" className={`flex items-center gap-3 w-fit`} {...darkMode ? {variant: "gradient"} : {color: "blue"}} >{!loading ? button_text : (
                    <>
                        Loading <svg className="animate-spin  h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    </>
                )}</Button>
            </div>
        </form>
    );
}