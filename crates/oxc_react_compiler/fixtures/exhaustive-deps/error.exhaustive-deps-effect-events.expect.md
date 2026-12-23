## Input

```javascript
// @validateExhaustiveEffectDependencies:"all"
import {useEffect, useEffectEvent} from 'react';

function Component({x, y, z}) {
  const effectEvent = useEffectEvent(() => {
    log(x);
  });

  const effectEvent2 = useEffectEvent(z => {
    log(y, z);
  });

  // error - do not include effect event in deps
  useEffect(() => {
    effectEvent();
  }, [effectEvent]);

  // error - do not include effect event in deps
  useEffect(() => {
    effectEvent2(z);
  }, [effectEvent2, z]);

  // error - do not include effect event captured values in deps
  useEffect(() => {
    effectEvent2(z);
  }, [y, z]);
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Found extra effect dependencies", labels: [LabeledSpan { label: Some("Functions returned from `useEffectEvent` must not be included in the dependency array. Remove `effectEvent` from the dependencies."), span: Span { start: 354, end: 365 }, primary: true }], help: Some("Extra dependencies can cause an effect to fire more often than it should, resulting in performance problems such as excessive renders and side effects"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("EffectExhaustiveDependencies") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/exhaustive-deps") } }
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Found extra effect dependencies", labels: [LabeledSpan { label: Some("Functions returned from `useEffectEvent` must not be included in the dependency array. Remove `effectEvent2` from the dependencies."), span: Span { start: 466, end: 478 }, primary: true }], help: Some("Extra dependencies can cause an effect to fire more often than it should, resulting in performance problems such as excessive renders and side effects"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("EffectExhaustiveDependencies") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/exhaustive-deps") } }
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Found extra effect dependencies", labels: [LabeledSpan { label: Some("Unnecessary dependency `y`"), span: Span { start: 598, end: 599 }, primary: true }], help: Some("Extra dependencies can cause an effect to fire more often than it should, resulting in performance problems such as excessive renders and side effects"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("EffectExhaustiveDependencies") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/exhaustive-deps") } }

```
