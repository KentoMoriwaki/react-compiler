## Input

```javascript
// @enableTransitivelyFreezeFunctionExpressions
function Component(props) {
  let x = {value: 0};
  const inner = () => {
    return x.value;
  };
  const outer = () => {
    return inner();
  };
  // Freezing outer should transitively freeze inner AND x (two levels deep).
  // x is only reachable through the function chain, not directly in JSX.
  const element = <Child fn={outer} />;
  // Mutating x after the freeze — TS should detect MutateFrozen,
  // Rust may not if transitive freeze didn't reach x.
  x.value = 1;
  return element;
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "This value cannot be modified", labels: [LabeledSpan { label: Some("value cannot be modified"), span: Span { start: 513, end: 514 }, primary: true }], help: Some("Modifying a value used previously in JSX is not allowed. Consider moving the modification before the JSX"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Immutability") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/immutability") } }

```
