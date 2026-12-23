## Input

```javascript
// Round 2 HIR: NUMERIC_VALUE_DIFF (2 files)
// Float parsing last-digit precision: TS=1.0666666666666667, Rust=1.0666666666666669
/**
 * @flow strict-local
 */
component RealTimeIcon() renders SVGIconBase {
  return (
    <SVGIconBase
      aspectRatio={1.0666666666666667}
      viewBox="0 0 16 15"></SVGIconBase>
  );
}

```

## Parse errors

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Expected a semicolon or an implicit semicolon after a statement, but found none", labels: [LabeledSpan { label: None, span: Span { start: 170, end: 170 }, primary: false }], help: Some("Try inserting a semicolon here"), note: None, severity: Error, code: OxcCode { scope: None, number: None }, url: None } }

```
