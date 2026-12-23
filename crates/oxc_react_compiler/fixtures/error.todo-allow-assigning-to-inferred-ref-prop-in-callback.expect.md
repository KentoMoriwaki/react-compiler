## Input

```javascript
// @validateRefAccessDuringRender

function useHook(parentRef) {
  // Some components accept a union of "callback" refs and ref objects, which
  // we can't currently represent
  const elementRef = useRef(null);
  const handler = instance => {
    elementRef.current = instance;
    if (parentRef != null) {
      if (typeof parentRef === 'function') {
        // This call infers the type of `parentRef` as a function...
        parentRef(instance);
      } else {
        // So this assignment fails since we don't know its a ref
        parentRef.current = instance;
      }
    }
  };
  return handler;
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "This value cannot be modified", labels: [LabeledSpan { label: Some("`parentRef` cannot be modified"), span: Span { start: 540, end: 549 }, primary: true }, LabeledSpan { label: Some("`parentRef` originates here"), span: Span { start: 52, end: 61 }, primary: false }], help: Some("Do not mutate component props or hook arguments. If the value should change, update it where it is owned and pass an update callback, or use local state"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Immutability") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/immutability") } }
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Cannot modify local variables after render completes", labels: [LabeledSpan { label: Some("This modifies `parentRef`"), span: Span { start: 540, end: 549 }, primary: true }, LabeledSpan { label: Some("This function may (indirectly) reassign or modify `parentRef` after render"), span: Span { start: 230, end: 243 }, primary: false }], help: Some("This argument is a function which may reassign or mutate `parentRef` after render, which can cause inconsistent behavior on subsequent renders. Consider using state instead"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Immutability") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/immutability") } }

```
