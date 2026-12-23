## Input

```javascript
function useFoo(props) {
  [x] = props;
  return {x};
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Cannot reassign variables declared outside of the component/hook", labels: [LabeledSpan { label: Some("`x` cannot be reassigned"), span: Span { start: 28, end: 29 }, primary: true }], help: Some("Variable `x` is declared outside of the component/hook. Reassigning this value during render is a side effect which can cause unpredictable behavior. If this variable is used in rendering, use useState instead. Otherwise, update it in an effect"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Globals") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/globals") } }

```
