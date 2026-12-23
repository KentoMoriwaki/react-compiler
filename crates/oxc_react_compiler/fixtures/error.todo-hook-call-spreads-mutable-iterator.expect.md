## Input

```javascript
import {useIdentity} from 'shared-runtime';

function Component() {
  const items = makeArray(0, 1, 2, null, 4, false, 6);
  return useIdentity(...items.values());
}

export const FIXTURE_ENTRYPOINT = {
  fn: Component,
  params: [],
  sequentialRenders: [{}, {}],
};

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Support spread syntax for hook arguments", labels: [LabeledSpan { label: None, span: Span { start: 147, end: 161 }, primary: true }], help: Some("Rewrite the highlighted code using syntax supported by React Compiler"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Advice, code: OxcCode { scope: Some("react-compiler"), number: Some("Todo") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/unsupported-syntax") } }

```
