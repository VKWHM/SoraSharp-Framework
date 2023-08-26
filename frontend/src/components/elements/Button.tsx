import React from "react";
import {ButtonProps} from "../../types/Elements";
export default function Button({children, ...props}: ButtonProps) {
    return (
        <button {...props} className={`transition duration-150 w-fit max-w-1/2 py-2 px-4 bg-primary dark:bg-d-primary text-white rounded-lg dark:hover:shadow-d-primary hover:shadow-primary hover:shadow-sm focus:outline-none flex items-center justify-between gap-2`}>
            {children}
        </button>
    );
}