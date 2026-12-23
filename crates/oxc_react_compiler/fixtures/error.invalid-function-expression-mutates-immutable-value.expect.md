## Input

```javascript
function Component(props) {
  const [x, setX] = useState({value: ''});
  const onChange = e => {
    // INVALID! should use copy-on-write and pass the new value
    x.value = e.target.value;
    setX(x);
  };
  return <input value={x.value} onChange={onChange} />;
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "This value cannot be modified", labels: [LabeledSpan { label: Some("`x` cannot be modified"), span: Span { start: 165, end: 166 }, primary: true }, LabeledSpan { label: Some("`x` originates here"), span: Span { start: 37, end: 38 }, primary: false }], help: Some("Modifying a value returned from 'useState()', which should not be modified directly. Use the setter function to update instead"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Immutability") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/immutability") } }

```
