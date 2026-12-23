## Input

```javascript
// HIR Pattern: FN_TYPE_MISMATCH (10 files, 3%)
// TS classifies as fn_type: Other, Rust classifies as fn_type: Component

/**
 * @flow strict-local
 */
export default component EmbedRich() {
  if (media) {
    if (post.videoUrl != null && post.videoUrl !== '') {
      renderAboveImage('EmbedVideo', <EmbedVideo post={post} />);
    }
  }
  return;
}

```

## Parse errors

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Expected a semicolon or an implicit semicolon after a statement, but found none", labels: [LabeledSpan { label: None, span: Span { start: 177, end: 177 }, primary: false }], help: Some("Try inserting a semicolon here"), note: None, severity: Error, code: OxcCode { scope: None, number: None }, url: None } }

```
