## Input

```javascript
// @validateNoVoidUseMemo @loggerTestOnly
function Component() {
  const value = useMemo(() => {
    console.log('computing');
  }, []);
  const value2 = React.useMemo(() => {
    console.log('computing');
  }, []);
  return (
    <div>
      {value}
      {value2}
    </div>
  );
}

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
// @validateNoVoidUseMemo @loggerTestOnly
function Component() {
	const $ = _c(1);
	console.log("computing");
	console.log("computing");
	let t0;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		t0 = <div>{undefined}{undefined}</div>;
		$[0] = t0;
	} else {
		t0 = $[0];
	}
	return t0;
}

```

## Diagnostics

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "useMemo() callbacks must return a value", labels: [LabeledSpan { label: Some("useMemo() callbacks must return a value"), span: Span { start: 89, end: 96 }, primary: true }], help: Some("This useMemo() callback doesn't return a value. useMemo() is for computing and caching values, not for arbitrary side effects"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("VoidUseMemo") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/use-memo") } }
OxcDiagnostic { inner: OxcDiagnosticInner { message: "useMemo() callbacks must return a value", labels: [LabeledSpan { label: Some("useMemo() callbacks must return a value"), span: Span { start: 168, end: 175 }, primary: true }], help: Some("This useMemo() callback doesn't return a value. useMemo() is for computing and caching values, not for arbitrary side effects"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("VoidUseMemo") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/use-memo") } }

```
