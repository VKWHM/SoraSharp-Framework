import {JSX} from "react";
import {DivProps} from "../../types/Elements";
export default function Container(props: DivProps): JSX.Element {
    return (
        <div className={`transition-colors duration-150 my-shadow dark:my-d-shadow dark:bg-d-secondary dark:text-white bg-white rounded-lg p-5 max-h-[500px] sm:max-h-none ${props.className}`}>
            {props.children}
        </div>
    );
}