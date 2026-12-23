## Input

```javascript
// @validateNoSetStateInRender @enableTreatSetIdentifiersAsStateSetters
function Component() {
  const [state, setState] = useCustomState(0);
  const aliased = setState;

  setState(1);
  aliased(2);

  return state;
}

function useCustomState(init) {
  return useState(init);
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Cannot call setState during render", labels: [LabeledSpan { label: Some("Found setState() in render"), span: Span { start: 173, end: 181 }, primary: true }], help: Some("Calling setState during render may trigger an infinite loop.\n* To reset state when other state/props change, store the previous value in state and update conditionally.\n* To derive data from other state/props, compute the derived data during render without using state"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("RenderSetState") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/set-state-in-render") } }
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Cannot call setState during render", labels: [LabeledSpan { label: Some("Found setState() in render"), span: Span { start: 188, end: 195 }, primary: true }], help: Some("Calling setState during render may trigger an infinite loop.\n* To reset state when other state/props change, store the previous value in state and update conditionally.\n* To derive data from other state/props, compute the derived data during render without using state"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("RenderSetState") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/set-state-in-render") } }

```
