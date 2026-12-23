## Input

```tsx
function Component() {
  let value: number | undefined;
  const a = async () => {
    value = 1;
  };
  const b = async () => {
    value = 2;
  };
  return <div>{[a, b]}</div>;
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Cannot reassign variable in async function", labels: [LabeledSpan { label: Some("Cannot reassign `value`"), span: Span { start: 86, end: 91 }, primary: true }, LabeledSpan { label: Some("`value` is declared here"), span: Span { start: 29, end: 34 }, primary: false }], help: Some("Reassigning a variable in an async function can cause inconsistent behavior on subsequent renders. Consider using state instead"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Immutability") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/immutability") } }

```
