## Input

```javascript
function Component(props) {
  const context = useContext(FooContext);
  context.value = props.value;
  return context.value;
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "This value cannot be modified", labels: [LabeledSpan { label: Some("value cannot be modified"), span: Span { start: 72, end: 79 }, primary: true }], help: Some("Modifying a value returned from 'useContext()' is not allowed."), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Immutability") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/immutability") } }

```
