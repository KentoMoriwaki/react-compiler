## Input

```javascript
import {useEffect} from 'react';

export function Foo() {
  useEffect(() => {
    try {
      // do something
    } catch ({status}) {
      // do something
    }
  }, []);
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "(BuildHIR::lowerAssignment) Could not find binding for declaration.", labels: [LabeledSpan { label: None, span: Span { start: 124, end: 130 }, primary: true }], help: Some("Please report this internal React Compiler error to Oxc with a minimal reproduction"), note: Some("This is an internal React Compiler error; the component or hook was not optimized"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Invariant") }, url: Some("https://github.com/oxc-project/oxc/issues/new/choose") } }

```
