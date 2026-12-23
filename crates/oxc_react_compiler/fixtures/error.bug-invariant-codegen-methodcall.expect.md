## Input

```javascript
const YearsAndMonthsSince = () => {
  const diff = foo();
  const months = Math.floor(diff.bar());
  return <>{months}</>;
};

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "[Codegen] Internal error: MethodCall::property must be an unpromoted + unmemoized MemberExpression", labels: [LabeledSpan { label: Some("Got: 'Identifier'"), span: Span { start: 75, end: 85 }, primary: true }], help: Some("Please report this internal React Compiler error to Oxc with a minimal reproduction"), note: Some("This is an internal React Compiler error; the component or hook was not optimized"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Invariant") }, url: Some("https://github.com/oxc-project/oxc/issues/new/choose") } }

```
