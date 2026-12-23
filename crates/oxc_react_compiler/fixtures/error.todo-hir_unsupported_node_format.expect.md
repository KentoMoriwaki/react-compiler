## Input

```javascript
// HIR Pattern: UNSUPPORTED_NODE_FORMAT (186 files, 56%)
// UnsupportedNode: TS includes type:"Import", Rust omits it
// Also: error reason text differs

const ConfirmationCodeInput = React.lazy(
  () => import('ConfirmationCodeInput.react')
) as React.ComponentType<React.ElementConfig<ConfirmationCodeInputType>>;
export const examples = [
  {
    render(): React.MixedElement {
      return (
        <ConfirmationCodeInput
          helperText={isCompleted && `Your code entry is completed: ${value}`}
          label={fbt()}
        />
      );
    },
  },
];

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "(BuildHIR::lowerExpression) Handle Import expressions", labels: [LabeledSpan { label: None, span: Span { start: 204, end: 210 }, primary: true }], help: Some("Rewrite the highlighted code using syntax supported by React Compiler"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Advice, code: OxcCode { scope: Some("react-compiler"), number: Some("Todo") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/unsupported-syntax") } }

```
