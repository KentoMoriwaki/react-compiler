## Input

```javascript
// @validateRefAccessDuringRender
/**
 * Fault tolerance test: two independent errors should both be reported.
 *
 * Error 1 (BuildHIR): `try/finally` is not supported
 * Error 2 (ValidateNoRefAccessInRender): reading ref.current during render
 */
function Component() {
  const ref = useRef(null);

  // Error: try/finally (Todo from BuildHIR)
  try {
    doSomething();
  } finally {
    cleanup();
  }

  // Error: reading ref during render
  const value = ref.current;

  return <div>{value}</div>;
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "`try`/`finally` without `catch` is not supported by React Compiler", labels: [LabeledSpan { label: Some("Unsupported `try` starts here"), span: Span { start: 347, end: 350 }, primary: true }, LabeledSpan { label: Some("This `finally` clause requires unsupported control flow"), span: Span { start: 375, end: 384 }, primary: false }], help: Some("React Compiler cannot analyze this control flow. Refactor the cleanup to avoid `finally`, or suppress this warning if this function should remain uncompiled"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Advice, code: OxcCode { scope: Some("react-compiler"), number: Some("Todo") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/unsupported-syntax") } }
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Cannot access refs during render", labels: [LabeledSpan { label: Some("Cannot access ref value during render"), span: Span { start: 460, end: 471 }, primary: true }], help: Some("React refs are values that are not needed for rendering. Refs should only be accessed outside of render, such as in event handlers or effects. Accessing a ref value (the `current` property) during render can cause your component not to update as expected"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Refs") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/refs") } }

```
