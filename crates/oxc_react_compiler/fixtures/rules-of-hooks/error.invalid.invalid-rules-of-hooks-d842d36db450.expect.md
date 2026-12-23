## Input

```javascript
// Invalid because it's dangerous and might not warn otherwise.
// This *must* be invalid.
function createComponent() {
  return function ComponentWithConditionalHook() {
    if (cond) {
      useConditionalHook();
    }
  };
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Hooks must be called at the top level of a function component or custom Hook", labels: [LabeledSpan { label: Some("This Hook is called inside a nested function"), span: Span { start: 193, end: 211 }, primary: true }, LabeledSpan { label: Some("This is the nested function"), span: Span { start: 129, end: 170 }, primary: false }], help: Some("Cannot call hook within a function expression"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Hooks") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/rules-of-hooks") } }

```
