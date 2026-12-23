## Input

```javascript
function Component(props) {
  let i = 0;
  for (let x = 0; useHook(x) < 10; useHook(i), x++) {
    i += useHook(x);
  }
  return i;
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Unexpected empty block with `goto` terminal", labels: [LabeledSpan { label: Some("Unexpected empty block with `goto` terminal"), span: Span { start: 9, end: 18 }, primary: true }], help: Some("Block bb5 is empty"), note: Some("This is an internal React Compiler error; the component or hook was not optimized"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Invariant") }, url: Some("https://github.com/oxc-project/oxc/issues/new/choose") } }

```
