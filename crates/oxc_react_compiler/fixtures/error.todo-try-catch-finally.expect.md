## Input

```javascript
// @outputMode:"lint"
function Component() {
  try {
    doWork();
  } catch {
    recover();
  } finally {
    cleanup();
  }
}

```

## Code

```javascript
// @outputMode:"lint"
function Component() {
	try {
		doWork();
	} catch {
		recover();
	} finally {
		cleanup();
	}
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "(BuildHIR::lowerStatement) Handle TryStatement with a finalizer ('finally') clause", labels: [LabeledSpan { label: None, span: Span { start: 97, end: 106 }, primary: true }], help: Some("Rewrite the highlighted code using syntax supported by React Compiler"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Advice, code: OxcCode { scope: Some("react-compiler"), number: Some("Todo") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/unsupported-syntax") } }

```
