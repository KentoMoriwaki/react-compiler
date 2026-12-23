## Input

```javascript
// @loggerTestOnly @validateNoSetStateInEffects @outputMode:"lint"
import {useEffect, useState} from 'react';

function Component() {
  const [state, setState] = useState(0);
  const f = () => {
    setState(s => s + 1);
  };
  const g = () => {
    f();
  };
  useEffect(() => {
    g();
  });
  return state;
}

```

## Code

```javascript
// @loggerTestOnly @validateNoSetStateInEffects @outputMode:"lint"
import { useEffect, useState } from "react";
function Component() {
	const [state, setState] = useState(0);
	const f = () => {
		setState((s) => s + 1);
	};
	const g = () => {
		f();
	};
	useEffect(() => {
		g();
	});
	return state;
}

```

## Diagnostics

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Calling setState synchronously within an effect can trigger cascading renders", labels: [LabeledSpan { label: Some("Avoid calling setState() directly within an effect"), span: Span { start: 284, end: 285 }, primary: true }, LabeledSpan { label: Some("This is the containing effect"), span: Span { start: 262, end: 271 }, primary: false }], help: Some("Effects should synchronize React with external systems. Calling setState synchronously inside an effect starts another render and is usually unnecessary. Derive the value during render, initialize state directly, or update it from the event that caused the change. Use an effect only when synchronizing with an external system."), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("EffectSetState") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/set-state-in-effect") } }

```
