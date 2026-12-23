## Input

```javascript
// @skip
// Passed but should have failed

// Invalid because it's dangerous and might not warn otherwise.
// This *must* be invalid.
const FancyButton = forwardRef(function (props, ref) {
  if (props.fancy) {
    useCustomHook();
  }
  return <button ref={ref}>{props.children}</button>;
});

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Hooks must always be called in a consistent order and may not be called conditionally", labels: [LabeledSpan { label: Some("This Hook is called conditionally"), span: Span { start: 214, end: 227 }, primary: true }], help: Some("Call Hooks unconditionally at the top level of the component or custom Hook"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Hooks") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/rules-of-hooks") } }

```
