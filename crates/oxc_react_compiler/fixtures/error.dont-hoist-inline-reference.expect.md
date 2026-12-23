## Input

```javascript
import {identity} from 'shared-runtime';
function useInvalid() {
  const x = identity(x);
  return x;
}

export const FIXTURE_ENTRYPOINT = {
  fn: useInvalid,
  params: [],
};

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "[hoisting] EnterSSA: Expected identifier to be defined before being used", labels: [LabeledSpan { label: Some("`x$1` is used before it is defined"), span: Span { start: 67, end: 89 }, primary: true }], help: Some("Identifier x$1 is undefined"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Advice, code: OxcCode { scope: Some("react-compiler"), number: Some("Todo") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/unsupported-syntax") } }

```
