## Input

```javascript
// Expected to fail

// Invalid because it's dangerous and might not warn otherwise.
// This *must* be invalid.
function useHook() {
  a && useHook1();
  b && useHook2();
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Hooks must always be called in a consistent order and may not be called conditionally", labels: [LabeledSpan { label: Some("This Hook is called conditionally"), span: Span { start: 140, end: 148 }, primary: true }], help: Some("Call Hooks unconditionally at the top level of the component or custom Hook"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Hooks") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/rules-of-hooks") } }
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Hooks must always be called in a consistent order and may not be called conditionally", labels: [LabeledSpan { label: Some("This Hook is called conditionally"), span: Span { start: 159, end: 167 }, primary: true }], help: Some("Call Hooks unconditionally at the top level of the component or custom Hook"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Hooks") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/rules-of-hooks") } }

```
