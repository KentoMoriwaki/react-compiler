## Input

```javascript
function Component(props) {
  eval('props.x = true');
  return <div />;
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "The 'eval' function is not supported", labels: [LabeledSpan { label: Some("`eval` cannot be analyzed by React Compiler"), span: Span { start: 30, end: 34 }, primary: true }], help: Some("Eval is an anti-pattern in JavaScript, and the code executed cannot be evaluated by React Compiler"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Warning, code: OxcCode { scope: Some("react-compiler"), number: Some("UnsupportedSyntax") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/unsupported-syntax") } }

```
