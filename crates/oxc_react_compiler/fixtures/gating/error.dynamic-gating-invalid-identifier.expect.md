## Input

```javascript
// @dynamicGating:{"source":"shared-runtime"}

function Foo() {
  'use memo if(true)';
  return <div>hello world</div>;
}

export const FIXTURE_ENTRYPOINT = {
  fn: Foo,
  params: [{}],
};

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Dynamic gating directive is not a valid JavaScript identifier", labels: [LabeledSpan { label: Some("Invalid gating condition"), span: Span { start: 66, end: 85 }, primary: true }], help: Some("Found 'use memo if(true)'"), note: Some("React Compiler could not continue with this configuration"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Gating") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/gating") } }

```
