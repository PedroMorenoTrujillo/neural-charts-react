import { createChart } from '@neural-charts/web';
import type { ChartController, ChartData, ChartGanttDragEvent, ChartGanttTaskEdit, ChartMountOptions, ChartOptions } from '@neural-charts/web';
import { useEffect, useId, useImperativeHandle, useRef } from 'react';
import type { Ref } from 'react';

export interface ChartHandle {
  getController(): ChartController | undefined;
}

export interface ChartProps extends Omit<ChartMountOptions, 'instanceId'> {
  readonly data: ChartData;
  readonly options: ChartOptions;
  readonly instanceId?: string;
  readonly className?: string;
  readonly ref?: Ref<ChartHandle>;
}

interface MountedChart {
  readonly controller: ChartController;
  readonly instanceId: string;
  readonly synchronization: ChartMountOptions['synchronization'];
  data: ChartData;
  options: ChartOptions;
  content: ChartMountOptions['content'];
}

export function Chart(props: ChartProps) {
  const autoId = useId();
  const instanceId = props.instanceId ?? 'react-' + autoId.replace(/[^a-zA-Z0-9_-]/g, '-');
  const { data, options, content, synchronization } = props;
  const host = useRef<HTMLDivElement>(null);
  const mounted = useRef<MountedChart | null>(null);
  const callbacks = useRef(props);

  useEffect(() => {
    callbacks.current = props;
  }, [props]);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const edit = (event: Event) => callbacks.current.onGanttTaskEdit?.((event as CustomEvent<ChartGanttTaskEdit>).detail);
    const drag = (event: Event) => callbacks.current.onGanttDrag?.((event as CustomEvent<ChartGanttDragEvent>).detail);
    element.addEventListener('neural-gantt-task-edit', edit);
    element.addEventListener('neural-gantt-drag', drag);
    return () => {
      element.removeEventListener('neural-gantt-task-edit', edit);
      element.removeEventListener('neural-gantt-drag', drag);
    };
  }, []);

  useEffect(() => () => {
    mounted.current?.controller.destroy();
    mounted.current = null;
  }, []);

  useEffect(() => {
    if (!host.current) return;
    let chart = mounted.current;
    if (chart && (chart.instanceId !== instanceId || chart.synchronization !== synchronization)) {
      chart.controller.destroy();
      chart = mounted.current = null;
    }

    if (!chart) {
      const result = createChart(host.current, data, options, {
        instanceId,
        ...(synchronization === undefined ? {} : { synchronization }),
        content,
        onPointActivate: event => callbacks.current.onPointActivate?.(event),
        onNetworkNodeEdit: event => callbacks.current.onNetworkNodeEdit?.(event),
        onPlotActivate: event => callbacks.current.onPlotActivate?.(event),
        onSelectionChange: selected => callbacks.current.onSelectionChange?.(selected),
        onHiddenSeriesChange: hidden => callbacks.current.onHiddenSeriesChange?.(hidden),
        onViewportChange: viewport => callbacks.current.onViewportChange?.(viewport),
        onDiagnostic: diagnostic => callbacks.current.onDiagnostic?.(diagnostic),
      });
      if (result.status === 'invalid') {
        callbacks.current.onDiagnostic?.(result.diagnostic);
        return;
      }
      mounted.current = { controller: result.value, instanceId, synchronization, data, options, content };
      return;
    }

    if (chart.data === data && chart.options === options && chart.content === content) return;
    const result = chart.data === data
      ? chart.controller.updateOptions(options, content)
      : chart.controller.update(data, options, content);
    if (result.status === 'invalid') {
      callbacks.current.onDiagnostic?.(result.diagnostic);
      return;
    }
    Object.assign(chart, { data, options, content });
  }, [data, options, content, instanceId, synchronization]);

  useImperativeHandle(props.ref, () => ({ getController: () => mounted.current?.controller }), []);
  return <div ref={host} className={props.className} />;
}

export type { ChartData, ChartOptions, ChartController, ChartMountOptions, ChartPlotActivation, ChartPointAnnotation } from '@neural-charts/web';
export type { ChartNetworkEditingOptions, ChartNetworkNodeEdit } from '@neural-charts/web';
