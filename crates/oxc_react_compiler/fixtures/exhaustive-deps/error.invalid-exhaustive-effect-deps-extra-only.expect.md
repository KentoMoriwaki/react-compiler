## Input

```javascript
// @validateExhaustiveEffectDependencies:"extra-only"
import {useEffect} from 'react';

function Component({x, y, z}) {
  // no error: missing dep not reported in extra-only mode
  useEffect(() => {
    log(x);
  }, []);

  // error: extra dep - y
  useEffect(() => {
    log(x);
  }, [x, y]);

  // error: extra dep - y (missing dep - z not reported)
  useEffect(() => {
    log(x, z);
  }, [x, y]);

  // error: extra dep - x.y
  useEffect(() => {
    log(x);
  }, [x.y]);
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Found extra effect dependencies", labels: [LabeledSpan { label: Some("Unnecessary dependency `y`"), span: Span { start: 289, end: 290 }, primary: true }], help: Some("Extra dependencies can cause an effect to fire more often than it should, resulting in performance problems such as excessive renders and side effects"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("EffectExhaustiveDependencies") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/exhaustive-deps") } }
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Found extra effect dependencies", labels: [LabeledSpan { label: Some("Unnecessary dependency `y`"), span: Span { start: 396, end: 397 }, primary: true }], help: Some("Extra dependencies can cause an effect to fire more often than it should, resulting in performance problems such as excessive renders and side effects"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("EffectExhaustiveDependencies") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/exhaustive-deps") } }
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Found extra effect dependencies", labels: [LabeledSpan { label: Some("Overly precise dependency `x.y`, use `x` instead"), span: Span { start: 468, end: 471 }, primary: true }], help: Some("Extra dependencies can cause an effect to fire more often than it should, resulting in performance problems such as excessive renders and side effects"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("EffectExhaustiveDependencies") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/exhaustive-deps") } }

```
