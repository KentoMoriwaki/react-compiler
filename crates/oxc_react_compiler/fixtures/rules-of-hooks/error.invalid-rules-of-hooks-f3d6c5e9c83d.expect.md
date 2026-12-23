## Input

```javascript
// Expected to fail

// Invalid because it's dangerous and might not warn otherwise.
// This *must* be invalid.
function useHook() {
  if (b) {
    console.log('true');
  } else {
    console.log('false');
  }
  if (a) return;
  useState();
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Hooks must always be called in a consistent order and may not be called conditionally", labels: [LabeledSpan { label: Some("This Hook is called conditionally"), span: Span { start: 229, end: 237 }, primary: true }], help: Some("Call Hooks unconditionally at the top level of the component or custom Hook"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Hooks") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/rules-of-hooks") } }

```
