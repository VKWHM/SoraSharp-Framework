import React, {useContext} from 'react';
import {CardBody, Card, CardHeader, Typography} from "@material-tailwind/react";
import {darkModeContext} from "$/components/utils/Contexts.tsx";
interface TableProps {
    dependendOn: boolean;
    title: string;
    description: string;
    headerElement: React.ReactNode;
    columns: string[];
    children: React.ReactNode;
}

export const Table: React.FC<TableProps> = (props) => {
    const {darkMode} = useContext(darkModeContext)
    return (
        <Card placeholder={undefined}
              className={`dark:bg-d-secondary w-full row-span-4 ${!props.dependendOn && "opacity-60 cursor-progress"} shadow-[2px_2px_30px_#c9c9c9] dark:shadow-[2px_2px_30px_rgba(0,0,0,0.75)]`}>
            <CardHeader placeholder={undefined} floated={false} shadow={false} className={`dark:bg-d-secondary rounded-none overflow-visible`}>
                <div className={`mb-3 flex items-center justify-between gap-8`}>
                    <div>
                        <Typography placeholder={undefined} variant="h5" {...!darkMode && {color: "blue-gray"}}
                                    className={`dark:text-d-quinary`}>
                            {props.title}
                        </Typography>
                        <Typography placeholder={undefined} variant="small" {...!darkMode && {color: "gray"}}
                                    className="mt-1 font-normal dark:text-gray-400">
                            {props.description}
                        </Typography>
                    </div>
                    {props.headerElement}
                </div>
            </CardHeader>
            <CardBody placeholder={undefined} className={`overflow-scroll px-0 max-h-[300px] rounded-b-2xl`}>
                <table className="w-full min-w-max table-auto text-center">
                    <thead>
                    <tr>
                        {props.columns.map((head) => (
                            <th
                                key={head}
                                className="border-y dark:border-blue-gray-700 border-blue-gray-100 bg-gray-200 p-3 dark:bg-blue-gray-900"
                            >
                                <Typography placeholder={undefined}
                                            variant="small"
                                            {...!darkMode && {color: "blue-gray"}}
                                            className="font-normal leading-none opacity-70 dark:text-white"
                                >
                                    {head}
                                </Typography>
                            </th>
                        ))}
                    </tr>
                    </thead>
                    <tbody>
                        {props.children}
                    </tbody>
                </table>
            </CardBody>
        </Card>
    )
}