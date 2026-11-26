# Neural Charts for React

React 19 adapter for Neural Charts Web. Render interactive SVG charts with the same data, options and events as the Web renderer.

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
