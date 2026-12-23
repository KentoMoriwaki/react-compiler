## Input

```javascript
function Component(props) {
  let x = makeObject();
  x.foo(([[x]] = makeObject()));
  return x;
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Const declaration cannot be referenced as an expression", labels: [LabeledSpan { label: Some("this is Const"), span: Span { start: 61, end: 66 }, primary: true }], help: Some("Please report this internal React Compiler error to Oxc with a minimal reproduction"), note: Some("This is an internal React Compiler error; the component or hook was not optimized"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Invariant") }, url: Some("https://github.com/oxc-project/oxc/issues/new/choose") } }

```
