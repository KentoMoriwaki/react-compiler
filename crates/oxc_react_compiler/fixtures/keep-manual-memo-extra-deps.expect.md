## Input

```jsx
// @compilationMode:"infer" @panicThreshold:"none"
// `tick` is not read by the callback but must still recompute the value when it changes.
import { useMemo } from 'react';

function Clock({ tick, label }) {
  const now = useMemo(() => readGlobal(), [tick]);
  return <span title={label}>{now}</span>;
}

```

## Code

```jsx
// @compilationMode:"infer" @panicThreshold:"none"
// `tick` is not read by the callback but must still recompute the value when it changes.
import { useMemo } from "react";
function Clock({ tick, label }) {
	const now = useMemo(() => readGlobal(), [tick]);
	return <span title={label}>{now}</span>;
}

```

## Diagnostics

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Found extra memoization dependencies", labels: [LabeledSpan { label: Some("Unnecessary dependency `tick`"), span: Span { start: 252, end: 256 }, primary: true }], help: Some("Extra dependencies can cause a value to update more often than it should, resulting in performance problems such as excessive renders or effects firing too often"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("MemoDependencies") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/exhaustive-deps") } }

```
