## Input

```javascript
import {notAhookTypedAsHook} from 'ReactCompilerTest';

function Component() {
  return <div>{notAhookTypedAsHook()}</div>;
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Invalid type configuration for module", labels: [LabeledSpan { label: None, span: Span { start: 94, end: 113 }, primary: true }], help: Some("Expected type for object property 'useHookNotTypedAsHook' from module 'ReactCompilerTest' to be a hook based on the property name"), note: Some("React Compiler could not continue with this configuration"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Config") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/config") } }

```
