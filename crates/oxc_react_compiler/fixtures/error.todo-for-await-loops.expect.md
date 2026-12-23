## Input

```javascript
async function Component({items}) {
  const x = [];
  for await (const item of items) {
    x.push(item);
  }
  return x;
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "(BuildHIR::lowerStatement) Handle for-await loops", labels: [LabeledSpan { label: None, span: Span { start: 54, end: 65 }, primary: true }], help: Some("Rewrite the highlighted code using syntax supported by React Compiler"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Advice, code: OxcCode { scope: Some("react-compiler"), number: Some("Todo") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/unsupported-syntax") } }

```
