## Input

```javascript
// @validateExhaustiveMemoizationDependencies

import {useMemo} from 'react';
import {makeObject_Primitives, useIdentity} from 'shared-runtime';

function useHook() {
  // object is non-reactive but not memoized bc the mutation surrounds a hook
  const object = makeObject_Primitives();
  useIdentity();
  object.x = 0;
  const array = useMemo(() => [object], []);
  return array;
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Found missing memoization dependencies", labels: [LabeledSpan { label: Some("This dependency list is missing values used by the callback"), span: Span { start: 360, end: 362 }, primary: true }, LabeledSpan { label: Some("Missing dependency `object`"), span: Span { start: 351, end: 357 }, primary: false }], help: Some("Missing dependencies can cause a value to update less often than it should, resulting in stale UI"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("MemoDependencies") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/exhaustive-deps") } }

```
