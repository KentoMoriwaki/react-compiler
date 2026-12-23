## Input

```javascript
// Round 2 HIR: SEVERITY_DIFF (1 file from OTHER)
// delete on optional chain — TS: severity Error/Syntax, Rust: severity Hint/Todo
/**
 * @flow strict-local
 */
import {} from 'PreloadingTTL';
const preloadedRequests: Map<> = new Map();
export function execute(): Promise<{error?: APIErrorEventArgs['error'], ...}> {
  if (request.params != null && !(request.params instanceof FormData)) {
    delete request.params?.__entryPointPreloaded;
  }
  if (!consumers) {
    if (APIRequestMatchingUtils.areRequestsEquivalent()) {
    }
  }
}

```

## Parse errors

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Type argument list cannot be empty.", labels: [LabeledSpan { label: None, span: Span { start: 224, end: 226 }, primary: false }], help: None, note: None, severity: Error, code: OxcCode { scope: Some("TS"), number: Some("1099") }, url: None } }
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Unexpected token", labels: [LabeledSpan { label: None, span: Span { start: 312, end: 315 }, primary: false }], help: None, note: None, severity: Error, code: OxcCode { scope: None, number: None }, url: None } }

```
