## Input

```javascript
// @validateExhaustiveMemoizationDependencies

function Component() {
  const ref = useRef(null);
  const onChange = useCallback(() => {
    return ref.current.value;
  }, [ref.current.value]);

  return <input ref={ref} onChange={onChange} />;
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Found extra memoization dependencies", labels: [LabeledSpan { label: Some("Unnecessary dependency `ref.current.value`"), span: Span { start: 173, end: 190 }, primary: true }], help: Some("Extra dependencies can cause a value to update more often than it should, resulting in performance problems such as excessive renders or effects firing too often"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("MemoDependencies") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/exhaustive-deps") } }

```
