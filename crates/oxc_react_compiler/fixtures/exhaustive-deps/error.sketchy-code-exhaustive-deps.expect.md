## Input

```javascript
import {arrayPush} from 'shared-runtime';

// @validateExhaustiveMemoizationDependencies
function Component() {
  const item = [];
  const foo = useCallback(
    () => {
      arrayPush(item, 1);
    }, // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  return <Button foo={foo} />;
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Found missing memoization dependencies", labels: [LabeledSpan { label: Some("This dependency list is missing values used by the callback"), span: Span { start: 263, end: 265 }, primary: true }, LabeledSpan { label: Some("Missing dependency `item`"), span: Span { start: 186, end: 190 }, primary: false }], help: Some("Missing dependencies can cause a value to update less often than it should, resulting in stale UI"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("MemoDependencies") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/exhaustive-deps") } }

```
