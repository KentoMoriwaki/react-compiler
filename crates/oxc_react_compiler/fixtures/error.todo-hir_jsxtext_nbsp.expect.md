## Input

```javascript
// HIR Pattern: JSXTEXT_NBSP_ENCODING (29 files, 9%)
// TS renders &nbsp; as " ", Rust renders as "\u{a0}"

/**
 * @flow strict-local
 */
export default component HeadlineWithAddOn() {
  return (
    <Text>
      <Row>
        <RowItem>
          <Row verticalAlign="center">
            <RowItem xstyle={styles.nonBreakingSpace}>&nbsp;</RowItem>
          </Row>
        </RowItem>
      </Row>
    </Text>
  );
}

```

## Parse errors

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Expected a semicolon or an implicit semicolon after a statement, but found none", labels: [LabeledSpan { label: None, span: Span { start: 162, end: 162 }, primary: false }], help: Some("Try inserting a semicolon here"), note: None, severity: Error, code: OxcCode { scope: None, number: None }, url: None } }

```
