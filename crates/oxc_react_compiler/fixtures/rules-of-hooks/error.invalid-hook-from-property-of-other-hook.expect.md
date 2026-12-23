## Input

```javascript
function useFoo({data}) {
  const player = useVideoPlayer();
  const foo = player.useMedia();
  return foo;
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Hooks must be the same function on every render, but this value may change over time", labels: [LabeledSpan { label: Some("This Hook may change between renders"), span: Span { start: 75, end: 90 }, primary: true }], help: Some("Call a statically known Hook instead of selecting a Hook dynamically"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Hooks") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/rules-of-hooks") } }

```
