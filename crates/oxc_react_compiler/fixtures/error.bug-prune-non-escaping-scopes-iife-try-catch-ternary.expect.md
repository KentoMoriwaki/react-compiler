## Input

```javascript
// PruneNonEscapingScopes associates the inlined IIFE's scope with the returned
// temporary only through reassignments, while the scope's own declarations sit
// in the ternary `test` inside `try`, which is never visited as a memoization
// input — so no node is registered for the scope. Upstream fails the same
// "Expected a node for all scopes" invariant on this input; the function must
// bail out rather than crash.
export const Component = () => {
  const raw = useValue();
  return (() => {
    try {
      return check(raw) ? raw : null;
    } catch {
      return null;
    }
  })();
};

export const FIXTURE_ENTRYPOINT = {
  fn: Component,
  params: [],
};

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Expected a node for all scopes", labels: [LabeledSpan { label: Some("Expected a node for all scopes"), span: Span { start: 451, end: 458 }, primary: true }], help: Some("Please report this internal React Compiler error to Oxc with a minimal reproduction"), note: Some("This is an internal React Compiler error; the component or hook was not optimized"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Invariant") }, url: Some("https://github.com/oxc-project/oxc/issues/new/choose") } }

```
