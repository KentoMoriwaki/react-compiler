## Input

```jsx
// @compilationMode:"infer" @panicThreshold:"none"
// One useMemo has incomplete dependencies; skip the whole function, preserving both calls.
import { useMemo } from 'react';

function List({ s, items, title }) {
  const heading = useMemo(() => [title, items.length], [title, items]);
  const values = useMemo(() => sortBy(items, s), [items]);
  return <Rows heading={heading} values={values} />;
}

```

## Code

```jsx
// @compilationMode:"infer" @panicThreshold:"none"
// One useMemo has incomplete dependencies; skip the whole function, preserving both calls.
import { useMemo } from "react";
function List({ s, items, title }) {
	const heading = useMemo(() => [title, items.length], [title, items]);
	const values = useMemo(() => sortBy(items, s), [items]);
	return <Rows heading={heading} values={values} />;
}

```

## Diagnostics

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Found missing memoization dependencies", labels: [LabeledSpan { label: Some("This dependency list is missing values used by the callback"), span: Span { start: 335, end: 342 }, primary: true }, LabeledSpan { label: Some("Missing dependency `s`"), span: Span { start: 331, end: 332 }, primary: false }], help: Some("Missing dependencies can cause a value to update less often than it should, resulting in stale UI"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("MemoDependencies") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/exhaustive-deps") } }

```
