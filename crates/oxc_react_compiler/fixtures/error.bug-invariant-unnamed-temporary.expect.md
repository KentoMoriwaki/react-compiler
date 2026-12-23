## Input

```javascript
import Bar from './Bar';

export function Foo() {
  return (
    <Bar
      renderer={(...props) => {
        return <span {...props}>{displayValue}</span>;
      }}
    />
  );
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Expected temporaries to be promoted to named identifiers in an earlier pass", labels: [LabeledSpan { label: Some("Expected temporaries to be promoted to named identifiers in an earlier pass"), span: Span { start: 42, end: 45 }, primary: true }], help: Some("Please report this internal React Compiler error to Oxc with a minimal reproduction"), note: Some("This is an internal React Compiler error; the component or hook was not optimized"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Invariant") }, url: Some("https://github.com/oxc-project/oxc/issues/new/choose") } }

```
