## Input

```javascript
function Component(props) {
  let value;
  const object = {
    set value(v) {
      value = v;
    },
  };
  object.value = props.value;
  return <div>{value}</div>;
}

export const FIXTURE_ENTRYPOINT = {
  fn: foo,
  params: [{value: 0}],
  sequentialRenders: [{value: 1}, {value: 2}],
};

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "(BuildHIR::lowerExpression) Handle set functions in ObjectExpression", labels: [LabeledSpan { label: Some("Unsupported set function"), span: Span { start: 64, end: 67 }, primary: true }], help: Some("Rewrite the highlighted code using syntax supported by React Compiler"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Advice, code: OxcCode { scope: Some("react-compiler"), number: Some("Todo") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/unsupported-syntax") } }

```
