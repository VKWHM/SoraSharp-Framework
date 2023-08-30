import React from 'react';
import {InputProps} from "../../types/Elements";

interface Props extends InputProps {
    data: {
        value: string,
        error: string,
    }
    handler?: (event: React.ChangeEvent<HTMLInputElement>) => void;
}
export default function Input({handler, data, ...props}: Props) {
    return (
        <input value={data.value || ""} onChange={handler} className={`w-full py-2 px-3 mt-2 bg-tertiary transition duration-300 border border-solid hover:border-primary rounded-lg focus:outline-none focus:border-primary ${data.error ? "border-red-500" : ""}
             dark:bg-d-quaternary dark:hover:border-neutral-800 dark:focus:border-d-tertiary ${data.error ? "dark:border-red-500" : "dark:border-d-quaternary"}
            `} autoComplete={'off'}{...props}/>
    );
}