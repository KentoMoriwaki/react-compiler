## Input

```javascript
// Invalid because it's a common misunderstanding.
// We *could* make it valid but the runtime error could be confusing.
function createComponent() {
  return function ComponentWithHookInsideCallback() {
    useEffect(() => {
      useHookInsideCallback();
    });
  };
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Hooks must be called at the top level of a function component or custom Hook", labels: [LabeledSpan { label: Some("This Hook is called inside a nested function"), span: Span { start: 232, end: 253 }, primary: true }, LabeledSpan { label: Some("This is the nested function"), span: Span { start: 218, end: 225 }, primary: false }], help: Some("Cannot call hook within a function expression"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Hooks") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/rules-of-hooks") } }
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Hooks must be called at the top level of a function component or custom Hook", labels: [LabeledSpan { label: Some("This Hook is called inside a nested function"), span: Span { start: 208, end: 217 }, primary: true }, LabeledSpan { label: Some("This is the nested function"), span: Span { start: 159, end: 203 }, primary: false }], help: Some("Cannot call useEffect within a function expression"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Hooks") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/rules-of-hooks") } }

```
