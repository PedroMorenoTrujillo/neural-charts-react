import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { JSDOM } from 'jsdom';
import { act, createElement, createRef, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

let createChart;
mock.module('@neural-charts/web', {
  namedExports: { createChart: (...args) => createChart(...args) },
});
const { Chart } = await import('../dist/index.js');

const success = value => ({ status: 'ok', value });
const invalid = diagnostic => ({ status: 'invalid', diagnostic });
const data = { type: 'line', series: [{ name: 'Demanda', data: [{ x: 0, y: 12 }] }] };
const options = { title: 'Demanda semanal' };

function setup(t, strict = false) {
  const dom = new JSDOM('<div id="root"></div>');
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const root = createRoot(document.getElementById('root'));
  t.after(async () => {
    await act(async () => root.unmount());
    dom.window.close();
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
    delete globalThis.document;
    delete globalThis.window;
  });

  const mounts = [];
  createChart = (host, data, options, mount) => {
    const controller = {
      destroy: mock.fn(),
      update: mock.fn(() => success(undefined)),
      updateOptions: mock.fn(() => success(undefined)),
    };
    mounts.push({ host, data, options, mount, controller });
    return success(controller);
  };
  const render = props => act(async () => {
    const chart = createElement(Chart, props);
    root.render(strict ? createElement(StrictMode, null, chart) : chart);
  });
  return { mounts, render };
}

test('forwards Gantt edits and drag phases to current React callbacks', async t => {
  const { mounts, render } = setup(t, true);
  const stale = mock.fn(), edit = mock.fn(), drag = mock.fn();
  await render({ data, options, onGanttTaskEdit: stale });
  await render({ data, options, onGanttTaskEdit: edit, onGanttDrag: drag });
  const { host } = mounts.at(-1);
  const chart = host.appendChild(document.createElement('div'));
  const editDetail = { taskId: 'assembly', action: 'move' };
  const dragDetail = { taskId: 'assembly', phase: 'cancel' };
  chart.dispatchEvent(new window.CustomEvent('neural-gantt-task-edit', { detail: editDetail, bubbles: true }));
  chart.dispatchEvent(new window.CustomEvent('neural-gantt-drag', { detail: dragDetail, bubbles: true }));
  assert.equal(stale.mock.callCount(), 0);
  assert.deepEqual(edit.mock.calls.map(call => call.arguments), [[editDetail]]);
  assert.deepEqual(drag.mock.calls.map(call => call.arguments), [[dragDetail]]);
});

test('renders a host, keeps a controller across updates, and uses fresh callbacks', async t => {
  const { mounts, render } = setup(t);
  const ref = createRef();
  const signals = [
    'onPointActivate',
    'onPlotActivate',
    'onNetworkNodeEdit',
    'onSelectionChange',
    'onHiddenSeriesChange',
    'onViewportChange',
    'onDiagnostic',
  ];
  const callbacks = Object.fromEntries(signals.map(signal => [signal, mock.fn()]));
  const props = { data, options, className: 'weekly-chart', ref };
  await render(props);

  const [initial] = mounts;
  assert.equal(initial.host.className, 'weekly-chart');
  assert.match(initial.mount.instanceId, /^react-[\w-]+$/);
  assert.equal(Object.hasOwn(initial.mount, 'synchronization'), false);
  assert.equal(ref.current.getController(), initial.controller);
  for (const signal of signals) assert.doesNotThrow(() => initial.mount[signal]({ ignored: signal }));

  await render({ ...props, ...callbacks });
  for (const signal of signals) {
    const payload = { testedEvent: signal };
    initial.mount[signal](payload);
    assert.deepEqual(callbacks[signal].mock.calls[0].arguments, [payload], signal);
  }
  assert.equal(mounts.length, 1);
  assert.equal(initial.controller.update.mock.callCount(), 0);
  assert.equal(initial.controller.updateOptions.mock.callCount(), 0);

  const nextOptions = { title: 'Demanda diaria' };
  const content = { figureLabel: () => 'Demanda' };
  await render({ ...props, options: nextOptions });
  await render({ ...props, options: nextOptions, content });
  assert.deepEqual(initial.controller.updateOptions.mock.calls.map(call => call.arguments), [
    [nextOptions, undefined],
    [nextOptions, content],
  ]);

  const nextData = { ...data, series: [{ name: 'Demanda', data: [{ x: 0, y: 24 }] }] };
  await render({ ...props, data: nextData, options: nextOptions, content });
  assert.deepEqual(initial.controller.update.mock.calls[0].arguments, [nextData, nextOptions, content]);
  assert.equal(ref.current.getController(), initial.controller);

  const synchronization = { join: mock.fn() };
  await render({ ...props, instanceId: 'dashboard', synchronization });
  assert.equal(initial.controller.destroy.mock.callCount(), 1);
  assert.equal(mounts[1].mount.instanceId, 'dashboard');
  assert.equal(mounts[1].mount.synchronization, synchronization);
  assert.equal(ref.current.getController(), mounts[1].controller);

  await render({ ...props, instanceId: 'dashboard' });
  assert.equal(mounts[1].controller.destroy.mock.callCount(), 1);
  assert.equal(Object.hasOwn(mounts[2].mount, 'synchronization'), false);
  assert.equal(ref.current.getController(), mounts[2].controller);
  t.after(() => assert.equal(mounts[2].controller.destroy.mock.callCount(), 1));
});

test('retries a failed mount and preserves the controller when an update is rejected', async t => {
  const { render, mounts } = setup(t);
  const mountChart = createChart;
  const ref = createRef();
  const onDiagnostic = mock.fn();
  const mountDiagnostic = { code: 'INVALID_OPTIONS', path: 'options.title' };
  createChart = () => invalid(mountDiagnostic);

  await render({ data, options, ref });
  assert.equal(ref.current.getController(), undefined);
  await render({ data, options: { title: 'Inválido' }, ref, onDiagnostic });
  assert.deepEqual(onDiagnostic.mock.calls[0].arguments, [mountDiagnostic]);
  assert.equal(ref.current.getController(), undefined);

  createChart = mountChart;
  await render({ data, options, ref, onDiagnostic });
  const controller = mounts[0].controller;
  assert.equal(ref.current.getController(), controller);
  const updateDiagnostic = { code: 'INVALID_OPTIONS', path: 'options.height' };
  controller.updateOptions.mock.mockImplementationOnce(() => invalid(updateDiagnostic));
  await render({ data, options: { height: -1 }, ref });
  controller.updateOptions.mock.mockImplementationOnce(() => invalid(updateDiagnostic));
  await render({ data, options: { height: -1 }, ref, onDiagnostic });
  assert.deepEqual(onDiagnostic.mock.calls[1].arguments, [updateDiagnostic]);
  assert.equal(ref.current.getController(), controller);
  assert.equal(controller.destroy.mock.callCount(), 0);
  await render({ data, options, ref, onDiagnostic });
  assert.equal(controller.updateOptions.mock.callCount(), 2);
  await render({ data, options: { height: 250 }, ref, onDiagnostic });
  assert.deepEqual(controller.updateOptions.mock.calls.at(-1).arguments, [{ height: 250 }, undefined]);
});

test('StrictMode destroys each controller created by the effect exactly once', async t => {
  const { mounts, render } = setup(t, true);
  const ref = createRef();
  await render({ data, options, ref });
  assert.equal(mounts.length, 2);
  assert.equal(mounts[0].controller.destroy.mock.callCount(), 1);
  assert.equal(mounts[1].controller.destroy.mock.callCount(), 0);
  assert.equal(ref.current.getController(), mounts[1].controller);
  t.after(() => assert.equal(mounts[1].controller.destroy.mock.callCount(), 1));
});
