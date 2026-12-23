## Input

```typescript
// @validateBlocklistedImports:["DangerousImport"]
import {foo} from 'DangerousImport';
import {useIdentity} from 'shared-runtime';

function useHook() {
  useIdentity(foo);
  return;
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Import from a blocklisted module", labels: [LabeledSpan { label: Some("`DangerousImport` is blocklisted"), span: Span { start: 69, end: 86 }, primary: true }], help: Some("Remove the import from blocklisted module `DangerousImport`"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Advice, code: OxcCode { scope: Some("react-compiler"), number: Some("Todo") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/unsupported-syntax") } }

```
