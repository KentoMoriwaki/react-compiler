## Input

```typescript
import {useMemo} from 'react';

// react-hooks-deps would error on this code (complex expression in depslist),
// so Forget could bailout here
function App({text, hasDeps}) {
  const resolvedText = useMemo(
    () => {
      return text.toUpperCase();
    },
    hasDeps ? null : [text], // should be DCE'd
  );
  return resolvedText;
}

export const FIXTURE_ENTRYPOINT = {
  fn: App,
  params: ['TodoAdd'],
  isComponent: 'TodoAdd',
};

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Expected the dependency list for useMemo to be an array literal", labels: [LabeledSpan { label: Some("Expected the dependency list for useMemo to be an array literal"), span: Span { start: 263, end: 286 }, primary: true }], help: Some("Pass an array literal as the dependency list for useMemo"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("UseMemo") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/use-memo") } }

```
