## Input

```javascript
import fbt from 'fbt';

function Component({a, b}) {
  return (
    <fbt desc="Description">
      <fbt:enum enum-range={['avalue1', 'avalue1']} value={a} />{' '}
      <fbt:enum enum-range={['bvalue1', 'bvalue2']} value={b} />
    </fbt>
  );
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Support duplicate fbt tags", labels: [LabeledSpan { label: Some("Multiple `<fbt:enum>` tags found"), span: Span { start: 100, end: 108 }, primary: true }, LabeledSpan { label: Some("Multiple `<fbt:enum>` tags found"), span: Span { start: 170, end: 178 }, primary: false }], help: Some("Support `<fbt>` tags with multiple `<fbt:enum>` values"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Advice, code: OxcCode { scope: Some("react-compiler"), number: Some("Todo") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/unsupported-syntax") } }

```
