## Input

```javascript
function Component({useTag}) {
  return useTag`static`;
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Hooks must be the same function on every render, but this value may change over time", labels: [LabeledSpan { label: Some("This Hook may change between renders"), span: Span { start: 40, end: 46 }, primary: true }, LabeledSpan { label: Some("This dynamic Hook value originates here"), span: Span { start: 20, end: 26 }, primary: false }], help: Some("Call a statically known Hook instead of selecting a Hook dynamically"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Hooks") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/rules-of-hooks") } }

```
