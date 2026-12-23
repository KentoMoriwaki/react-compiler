## Input

```javascript
// Fixture to test that we show a hint to name as `ref` or `-Ref` when attempting
// to assign .current inside an effect
function Component({foo}) {
  useEffect(() => {
    foo.current = true;
  }, [foo]);
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "This value cannot be modified", labels: [LabeledSpan { label: Some("`foo` cannot be modified"), span: Span { start: 173, end: 176 }, primary: true }, LabeledSpan { label: Some("`foo` originates here"), span: Span { start: 141, end: 144 }, primary: false }], help: Some("Do not mutate component props or hook arguments. If the value should change, update it where it is owned and pass an update callback, or use local state\n\nHint: If this value is a Ref (value returned by `useRef()`), rename the variable to end in \"Ref\"."), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Immutability") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/immutability") } }

```
