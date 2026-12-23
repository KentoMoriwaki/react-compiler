## Input

```javascript
import {knownIncompatibleAliasing} from 'ReactCompilerKnownIncompatibleTest';

function Component() {
  const data = knownIncompatibleAliasing();
  return <div>{data}</div>;
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Use of incompatible library", labels: [LabeledSpan { label: Some("knownIncompatibleAliasing is known to be incompatible"), span: Span { start: 117, end: 142 }, primary: true }], help: Some("This API returns functions which cannot be memoized without leading to stale UI. To prevent this, by default React Compiler will skip memoizing this component/hook. However, you may see issues if values from this API are passed to other components/hooks that are memoized"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Warning, code: OxcCode { scope: Some("react-compiler"), number: Some("IncompatibleLibrary") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/incompatible-library") } }

```
