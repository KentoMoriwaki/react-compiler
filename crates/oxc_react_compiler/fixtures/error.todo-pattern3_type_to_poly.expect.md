## Input

```javascript
// Pattern 3: shapeId null→generated + return Type→Poly
// Generic function with Object.entries().reduce()
// Divergence: TS has shapeId:null, return:Type(32); Rust has shapeId:"<generated_1>", return:Poly

/**
 * @flow strict
 */
export default function flipAndAggregateObject<TValue extends string>(obj: {
  +[key: TKey]: TValue,
  ...
}): {} {
  return Object.entries(obj).reduce((acc, [currKey, currVal]) => {
    return {};
  }, {});
}

```

## Parse errors

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Unexpected token", labels: [LabeledSpan { label: None, span: Span { start: 314, end: 315 }, primary: false }], help: None, note: None, severity: Error, code: OxcCode { scope: None, number: None }, url: None } }

```
