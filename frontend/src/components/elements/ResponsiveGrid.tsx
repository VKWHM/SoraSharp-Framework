import React from "react";
import GridLayout from "react-grid-layout";
import {Card} from "@material-tailwind/react";
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';

interface GridProps {
    children: React.ReactNode[];
    breakpoints: Record<string, number>;
    cols: Record<string, number>;
    rowHeight: Record<string, number>;
}

interface GridState {
    isResizeEnabled: boolean;
    currentBreakpoint: string;
}

export class ResponsiveGrid extends React.Component<GridProps, GridState> {
    constructor(props: GridProps) {
        super(props);

        this.state = {
            isResizeEnabled: true,
            currentBreakpoint: 'lg', // Default breakpoint
        };
    }

    toggleResize = () => {
        this.setState((prevState) => ({
            isResizeEnabled: !prevState.isResizeEnabled,
        }));
    };

    handleResize = () => {
        const {breakpoints} = this.props;
        const windowWidth = window.innerWidth;
        const newBreakpoint = Object.keys(breakpoints).reduce(
            (prev, key) => (windowWidth < breakpoints[key] ? key : prev),
            'lg'
        );

        if (newBreakpoint !== this.state.currentBreakpoint) {
            this.setState({currentBreakpoint: newBreakpoint});
        }
    };

    componentDidMount() {
        window.addEventListener('resize', this.handleResize);
        this.handleResize(); // Initial call to set the correct breakpoint
    }

    componentWillUnmount() {
        window.removeEventListener('resize', this.handleResize);
    }

    render() {
        const {isResizeEnabled, currentBreakpoint} = this.state;
        const {children, breakpoints, cols, rowHeight} = this.props;

        const itemsPerRow = Math.floor(cols[currentBreakpoint] / 3);


        return (
            <div className="grid-container">
                <button onClick={this.toggleResize}>
                    {isResizeEnabled ? 'Disable Resize' : 'Enable Resize'}
                </button>
                <GridLayout
                    className="layout mx-0"
                    cols={cols[currentBreakpoint]}
                    rowHeight={rowHeight[currentBreakpoint]}
                    width={window.innerWidth - 20}
                    isResizable={isResizeEnabled}
                    isDraggable={isResizeEnabled}
                    resizeHandles={['se', 'nw']}
                >
                    {React.Children.map(children, (child, index) => (
                        <Card
                            key={"grid_child_" + index.toString()}
                            data-grid={{
                                x: (index % itemsPerRow) * (cols[currentBreakpoint] / itemsPerRow),
                                y: Math.floor(index / itemsPerRow),
                                w: cols[currentBreakpoint] / itemsPerRow, // Width is 1/3 of the current column size
                                h: cols[currentBreakpoint] / itemsPerRow, // Height is 1/3 of the current column size
                                // static: !isResizeEnabled,
                            }}
                            className={`w-full row-span-4 dark:bg-d-secondary  shadow-[2px_2px_30px_#c9c9c9] dark:shadow-[2px_2px_30px_rgba(0,0,0,0.75)] overflow-scroll`}>
                            {child}
                        </Card>
                    ))}
                </GridLayout>
            </div>
        );
    }
}