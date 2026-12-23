## Input

```javascript
// Round 2 HIR: FN_TYPE_MISMATCH (4 files)
// TS=Component, Rust=Other — component with default param using JSX fragment
/**
 * @flow strict-local
 */
export default component If(
  fallback: React.Node | (() => React.Node) = <></>
) {}

```

## Parse errors

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Expected a semicolon or an implicit semicolon after a statement, but found none", labels: [LabeledSpan { label: None, span: Span { start: 177, end: 177 }, primary: false }], help: Some("Try inserting a semicolon here"), note: None, severity: Error, code: OxcCode { scope: None, number: None }, url: None } }

```
