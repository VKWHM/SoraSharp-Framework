import React from 'react';
import {FormProps} from "../../types/Elements";
import DarkModeToggle from "../DarkModeToggle";

interface Props extends FormProps {
    button_text: string;
    children: React.ReactNode;
    handler?: (event: React.ChangeEvent<HTMLFormElement>) => void;
}

export default function Form({children, handler, button_text, ...props}: Props) {
    const [loading, setLoading] = React.useState(false);
    const submitHandler = (event: React.ChangeEvent<HTMLFormElement>) => {
        if (handler !== undefined) {
            setLoading(true);
            handler(event);
            setLoading(false);
        }
    };
    return (
        <form className="" onSubmit={submitHandler} {...props}>
            {children}
            <div className={`mt-5 ${loading && "opacity-50"}`}>
                <button type="submit" className="transition duration-150 w-fit max-w-1/2 py-2 px-4 bg-primary dark:bg-d-primary text-white rounded-lg dark:hover:shadow-d-primary hover:shadow-primary hover:shadow-sm focus:outline-none flex items-center justify-between gap-2">{!loading ? button_text : (
                    <>
                        Loading <svg className="animate-spin  h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    </>
                )}</button>
            </div>
        </form>
    );
}