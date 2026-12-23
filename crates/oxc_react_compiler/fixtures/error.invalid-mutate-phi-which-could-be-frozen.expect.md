## Input

```javascript
import {useHook} from 'shared-runtime';

function Component(props) {
  const frozen = useHook();
  let x;
  if (props.cond) {
    x = frozen;
  } else {
    x = {};
  }
  x.property = true;
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "This value cannot be modified", labels: [LabeledSpan { label: Some("value cannot be modified"), span: Span { start: 171, end: 172 }, primary: true }], help: Some("Modifying a value returned from a hook is not allowed. Consider moving the modification into the hook where the value is constructed"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Immutability") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/immutability") } }

```
