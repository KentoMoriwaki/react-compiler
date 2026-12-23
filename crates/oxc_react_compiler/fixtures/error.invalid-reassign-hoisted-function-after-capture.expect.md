## Input

```javascript
import {useIdentity} from 'shared-runtime';

// Reassigning a hoisted function after a frozen callback captured it is still
// reported; only the declaration's own initialization is allowed.
function Component() {
  const callback = useIdentity(() => format());
  format = () => 'reassigned';
  function format() {
    return 'declared';
  }
  return callback;
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Cannot access variable while it is being initialized", labels: [LabeledSpan { label: Some("`format` is read during its own initialization"), span: Span { start: 251, end: 257 }, primary: true }], help: Some("`format` is read while its declaration is still being initialized. Move the access after initialization. For a recursive callback, use a named function expression or restructure the callback so it does not capture itself during initialization"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Immutability") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/immutability") } }

```
