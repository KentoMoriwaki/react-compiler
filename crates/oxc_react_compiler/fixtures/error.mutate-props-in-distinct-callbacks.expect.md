## Input

```javascript
function useMutate(document) {
  const updateData = useCallback(() => {
    document.data = {};
  }, [document]);
  const updateTitle = useCallback(() => {
    document.title = '';
  }, [document]);
  const updateIcon = useCallback(() => {
    document.icon = '';
  }, [document]);
  return [updateData, updateTitle, updateIcon];
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "This value cannot be modified", labels: [LabeledSpan { label: Some("`document` cannot be modified"), span: Span { start: 76, end: 84 }, primary: true }, LabeledSpan { label: Some("`document` originates here"), span: Span { start: 19, end: 27 }, primary: false }], help: Some("Do not mutate component props or hook arguments. If the value should change, update it where it is owned and pass an update callback, or use local state"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Immutability") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/immutability") } }
OxcDiagnostic { inner: OxcDiagnosticInner { message: "This value cannot be modified", labels: [LabeledSpan { label: Some("`document` cannot be modified"), span: Span { start: 160, end: 168 }, primary: true }, LabeledSpan { label: Some("`document` originates here"), span: Span { start: 19, end: 27 }, primary: false }], help: Some("Do not mutate component props or hook arguments. If the value should change, update it where it is owned and pass an update callback, or use local state"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Immutability") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/immutability") } }
OxcDiagnostic { inner: OxcDiagnosticInner { message: "This value cannot be modified", labels: [LabeledSpan { label: Some("`document` cannot be modified"), span: Span { start: 244, end: 252 }, primary: true }, LabeledSpan { label: Some("`document` originates here"), span: Span { start: 19, end: 27 }, primary: false }], help: Some("Do not mutate component props or hook arguments. If the value should change, update it where it is owned and pass an update callback, or use local state"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Immutability") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/immutability") } }

```
