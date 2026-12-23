## Input

```javascript
import {createRef, forwardRef} from 'react';

const Component = forwardRef(
  (cb = () => ref.current++, ref = createRef()) => <div>{cb}</div>,
);

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "[hoisting] EnterSSA: Expected identifier to be defined before being used", labels: [LabeledSpan { label: Some("`ref$2` is used before it is defined"), span: Span { start: 105, end: 122 }, primary: true }], help: Some("Identifier ref$2 is undefined"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Advice, code: OxcCode { scope: Some("react-compiler"), number: Some("Todo") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/unsupported-syntax") } }

```
