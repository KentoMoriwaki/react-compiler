## Input

```javascript
function Component() {
  let x;
  const y = useMemo(() => {
    let z;
    x = [];
    z = true;
    return z;
  }, []);
  return [x, y];
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "useMemo() callbacks may not reassign variables declared outside of the callback", labels: [LabeledSpan { label: Some("Cannot reassign variable"), span: Span { start: 75, end: 76 }, primary: true }, LabeledSpan { label: Some("This variable is captured from outside the callback"), span: Span { start: 29, end: 30 }, primary: false }], help: Some("useMemo() callbacks must be pure functions and cannot reassign variables defined outside of the callback function"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("UseMemo") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/use-memo") } }

```
