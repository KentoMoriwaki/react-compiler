## Input

```javascript
// @validateNoImpureFunctionsInRender
import { useMemo } from 'react';

function Component() {
  const getDate = useMemo(() => {
    const result = new Date();
    let cached;
    return () => (cached ??= result);
  }, []);
  return <button onClick={getDate}>Read date</button>;
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Cannot call impure function during render", labels: [LabeledSpan { label: Some("Cannot call impure function"), span: Span { start: 148, end: 158 }, primary: true }], help: Some("`Date` is an impure function. Calling an impure function can produce unstable results that update unpredictably when the component re-renders"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Purity") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/purity") } }

```
