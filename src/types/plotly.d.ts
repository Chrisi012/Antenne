declare module 'plotly.js-dist-min' {
  const Plotly: unknown;
  export default Plotly;
}

declare module 'react-plotly.js/factory' {
  import type { ComponentType } from 'react';
  export interface PlotlyHoverPoint {
    x?: number;
    y?: number;
    r?: number;
    theta?: number;
    pointIndex?: number;
    curveNumber?: number;
  }

  export interface PlotlyHoverEvent {
    points?: PlotlyHoverPoint[];
  }

  export interface PlotParams {
    data: Record<string, unknown>[];
    layout: Record<string, unknown>;
    config?: Record<string, unknown>;
    style?: React.CSSProperties;
    className?: string;
    useResizeHandler?: boolean;
    onHover?: (event: PlotlyHoverEvent) => void;
    onUnhover?: () => void;
  }
  export default function createPlotlyComponent(
    plotly: unknown
  ): ComponentType<PlotParams>;
}
