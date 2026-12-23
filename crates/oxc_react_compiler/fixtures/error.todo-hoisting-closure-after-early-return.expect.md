## Input

```jsx
// @compilationMode:"infer"
export function Foo({ a, n, m }) {
  if (!a) {
    return null;
  }
  const el = wrap(() => <Bar v={n} />);
  const Bar = pick(m);
  return (
    <p>
      {el}
      <Bar v="direct" />
    </p>
  );
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "[hoisting] EnterSSA: Expected identifier to be defined before being used", labels: [LabeledSpan { label: Some("`Bar$9` is used before it is defined"), span: Span { start: 138, end: 158 }, primary: true }], help: Some("Identifier Bar$9 is undefined"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Advice, code: OxcCode { scope: Some("react-compiler"), number: Some("Todo") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/unsupported-syntax") } }

```
