## Input

```javascript
// @loggerTestOnly @validateStaticComponents @outputMode:"lint"
function Example(props) {
  const Component = createComponent();
  return <Component />;
}

```

## Code

```javascript
// @loggerTestOnly @validateStaticComponents @outputMode:"lint"
function Example(props) {
	const Component = createComponent();
	return <Component />;
}

```

## Diagnostics

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Cannot create components during render", labels: [LabeledSpan { label: Some("This component is created during render"), span: Span { start: 139, end: 148 }, primary: true }, LabeledSpan { label: Some("The component is created during render here"), span: Span { start: 110, end: 125 }, primary: false }], help: Some("Components created during render will reset their state each time they are created. Declare components outside of render"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("StaticComponents") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/static-components") } }

```
