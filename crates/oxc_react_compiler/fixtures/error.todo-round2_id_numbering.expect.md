## Input

```javascript
// Round 2 HIR: ID_NUMBERING_DIFF (12 files)
// Identifier IDs diverge — DeclareContext vs LoadGlobal for component ref param
/**
 * @flow strict-local
 */
export function makeComponentWithOnScroll<
  TElement extends ?HTMLElement = HTMLElement,
>() {
  component Wrapper(ref?: TRefFor<TElement>) {
    const innerOnScroll = useCallback(
      (e: SyntheticEvent<HTMLElement, Event>) => {}
    );
  }
}

```

## Parse errors

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Expected a semicolon or an implicit semicolon after a statement, but found none", labels: [LabeledSpan { label: None, span: Span { start: 265, end: 265 }, primary: false }], help: Some("Try inserting a semicolon here"), note: None, severity: Error, code: OxcCode { scope: None, number: None }, url: None } }

```
