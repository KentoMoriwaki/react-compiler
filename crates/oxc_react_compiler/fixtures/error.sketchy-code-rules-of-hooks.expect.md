## Input

```javascript
// @validateExhaustiveMemoizationDependencies:false
/* eslint-disable react-hooks/rules-of-hooks */
function lowercasecomponent() {
  const x = [];
  return <div>{x}</div>;
}
/* eslint-enable react-hooks/rules-of-hooks */

export const FIXTURE_ENTRYPOINT = {
  fn: lowercasecomponent,
  params: [],
  isComponent: false,
};

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "React rule suppression prevents optimization", labels: [LabeledSpan { label: Some("Found React rule suppression"), span: Span { start: 52, end: 99 }, primary: true }], help: Some("Remove the suppression and address the reported React rule violation"), note: Some("React Compiler has skipped optimizing this component because one or more React ESLint rules were disabled. React Compiler only works when your components follow all the rules of React, disabling them may result in unexpected or incorrect behavior. Found suppression `eslint-disable react-hooks/rules-of-hooks`"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Suppression") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks") } }

```
