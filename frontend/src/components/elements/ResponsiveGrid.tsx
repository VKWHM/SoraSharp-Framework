import React from "react";
import GridLayout, {Layout} from "react-grid-layout";
import {Card} from "@material-tailwind/react";
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';

interface GridProps {
    children: React.ReactNode[] | React.ReactNode;
    breakpoints: Record<string, number>;
    cols: Record<string, number>;
    rowHeight: Record<string, number>;
    pin: boolean;
    layout?: Layout[];
}

interface GridState {
    currentBreakpoint: string;
}

export class ResponsiveGrid extends React.Component<GridProps, GridState> {
    protected savedLayouts?: GridLayout.Layout[]

    constructor(props: GridProps) {
        super(props);

        const data = window.localStorage.getItem("control_page_responsive_grid_layouts");
        this.savedLayouts = data ? JSON.parse(data) : undefined;
        this.state = {
            currentBreakpoint: 'lg',
        };
    }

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
        this.handleResize();
    }

    componentWillUnmount() {
        window.removeEventListener('resize', this.handleResize);
    }

    saveLayouts(layout: GridLayout.Layout[]): void {
        const json = JSON.stringify(layout);
        window.localStorage.setItem("control_page_responsive_grid_layouts", json)

    }

    render() {
        const {currentBreakpoint} = this.state;
        const {children, cols, rowHeight} = this.props;

        const itemsPerRow = Math.floor(cols[currentBreakpoint] / 3);


        return (
            <div className="grid-container">
                <GridLayout
                    onLayoutChange={layout => this.saveLayouts(layout)}
                    className="layout mx-0"
                    cols={cols[currentBreakpoint]}
                    rowHeight={rowHeight[currentBreakpoint]}
                    width={window.innerWidth - 20}
                    isResizable={!this.props.pin}
                    isDraggable={!this.props.pin}
                    resizeHandles={['se', 'nw', 'sw', 'ne']}
                >
                    {React.Children.map(children, (child, index) => {
                        return (
                            <Card placeholder={undefined}
                                  key={"grid_child_" + index.toString()}

                                  data-grid={this.savedLayouts !== undefined && index < this.savedLayouts.length ? this.savedLayouts[index] : this.props.layout !== undefined && this.props.layout[index] !== undefined ? {
                                      ...this.props.layout[index],
                                      x: (index % itemsPerRow) * (cols[currentBreakpoint] / itemsPerRow),
                                      y: Math.floor(index / itemsPerRow),
                                  } : {
                                      x: (index % itemsPerRow) * (cols[currentBreakpoint] / itemsPerRow),
                                      y: Math.floor(index / itemsPerRow),
                                      w: cols[currentBreakpoint] / itemsPerRow,
                                      h: 3,
                                  }}
                                  className={`w-full dark:bg-d-secondary shadow-[2px_2px_30px_#c9c9c9] dark:shadow-[2px_2px_30px_rgba(0,0,0,0.75)] p-2`}>
                                {child}
                            </Card>
                        )
                    })}
                </GridLayout>
            </div>
        );
    }
}