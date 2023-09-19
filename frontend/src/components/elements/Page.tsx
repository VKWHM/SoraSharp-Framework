import React from 'react';
interface Props  {
    children: React.ReactNode | React.ReactNode[]
}
export default function Page({children}: Props) {
    return (
        <div className={`dark:my-bg-darker dark:text-white my-bg-lighter h-screen relative`} >
            <div className={`h-full overflow-y-scroll`} >
                {children}
            </div>
        </div>
    )
}