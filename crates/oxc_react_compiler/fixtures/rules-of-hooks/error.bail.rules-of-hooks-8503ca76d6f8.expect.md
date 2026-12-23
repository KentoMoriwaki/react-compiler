## Input

```javascript
// @skip
// Unsupported input

// Invalid because it's a common misunderstanding.
// We *could* make it valid but the runtime error could be confusing.
const ComponentWithHookInsideCallback = React.memo(props => {
  useEffect(() => {
    useHookInsideCallback();
  });
  return <button {...props} />;
});

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Hooks must be called at the top level of a function component or custom Hook", labels: [LabeledSpan { label: Some("This Hook is called inside a nested function"), span: Span { start: 238, end: 259 }, primary: true }, LabeledSpan { label: Some("This is the nested function"), span: Span { start: 226, end: 233 }, primary: false }], help: Some("Cannot call hook within a function expression"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Hooks") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/rules-of-hooks") } }

```
