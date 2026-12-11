# Neural Charts for React

[English](#quick-start) · [Español](#español)

React 19 adapter for Neural Charts Web. Render interactive SVG charts with the same data, options and events as the Web renderer.

## Quick start

```sh
npm install @neural-charts/react @neural-charts/web
```

Requires React 19 and a React DOM 19 application. TypeScript declarations are included.

```jsx
import { useState } from 'react';
import { Chart } from '@neural-charts/react';

const data = {
  type: 'line',
  axes: { x: { type: 'linear' }, y: { type: 'linear' } },
  series: [{
    id: 'visits',
    name: 'Visits',
    data: [{ id: 'mon', x: 1, y: 26 }, { id: 'tue', x: 2, y: 32 }],
  }],
};

export default function DailyVisits() {
  const [hiddenSeriesIds, setHiddenSeriesIds] = useState([]);
  return <Chart data={data} options={{ title: 'Daily visits', hiddenSeriesIds }}
    onHiddenSeriesChange={setHiddenSeriesIds} />;
}
```

Give the chart container an available width. Replace data and options when they change and keep the IDs of existing observations. The adapter updates the chart while mounted and disposes of it on unmount. In an application with React Server Components, render `Chart` from a client component.

Use a React ref and `getController()` to access exports. The controller is available after the chart mounts.

[Documentation and runnable examples](https://charts.neuralui.org/docs/react?framework=react)

For Gantt editing, use `onGanttTaskEdit` to receive and apply task changes with `applyGanttTaskEdit` from `@neural-charts/web`. Use `onGanttDrag` to observe drag phases. [Interactive example](https://charts.neuralui.org/charts/gantt/editing?framework=react&lang=en).

## Español

Adaptador de Neural Charts Web para React 19. En una aplicación React DOM 19, instala el adaptador y el renderer:

```sh
npm install @neural-charts/react @neural-charts/web
```

Importa `Chart` desde `@neural-charts/react` y pasa los datos y opciones como props. El [ejemplo anterior](#quick-start) muestra una serie de línea y estado controlado para la visibilidad de las series. Pasa un `instanceId` estable si necesitas identificar una gráfica concreta.

Consulta la [guía de React](https://charts.neuralui.org/docs/react?framework=react&lang=es) para ver eventos, personalización y ejemplos.

En un Gantt editable, recibe la propuesta mediante `onGanttTaskEdit` y aplícala a los datos con `applyGanttTaskEdit` de `@neural-charts/web`. `onGanttDrag` informa de las fases de arrastre. [Ejemplo interactivo](https://charts.neuralui.org/charts/gantt/editing?framework=react&lang=es).
