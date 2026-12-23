## Input

```javascript
function Component() {
  return get2();
  function get2() {
    return 2;
  }
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Support functions with unreachable code that may contain hoisted declarations", labels: [LabeledSpan { label: None, span: Span { start: 51, end: 55 }, primary: true }], help: Some("Rewrite the highlighted code using syntax supported by React Compiler"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Advice, code: OxcCode { scope: Some("react-compiler"), number: Some("Todo") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/unsupported-syntax") } }

```
