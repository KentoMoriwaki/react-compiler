## Input

```javascript
// @compilationMode:"infer"
function Component(props) {
  return (
    <fbt desc="test">
      <fbt:plural count={props.count} many="items" showCount="yes">
        item
      </fbt:plural>
      <fbt:param name="nested">
        {props.showAlt ? (
          <fbt desc="nested">
            <fbt:plural count={props.altCount} many="things">
              thing
            </fbt:plural>
          </fbt>
        ) : null}
      </fbt:param>
    </fbt>
  );
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Support duplicate fbt tags", labels: [LabeledSpan { label: Some("Multiple `<fbt:plural>` tags found"), span: Span { start: 96, end: 106 }, primary: true }, LabeledSpan { label: Some("Multiple `<fbt:plural>` tags found"), span: Span { start: 292, end: 302 }, primary: false }], help: Some("Support `<fbt>` tags with multiple `<fbt:plural>` values"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Advice, code: OxcCode { scope: Some("react-compiler"), number: Some("Todo") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/unsupported-syntax") } }

```
