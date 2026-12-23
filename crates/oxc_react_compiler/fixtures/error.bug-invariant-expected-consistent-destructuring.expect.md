## Input

```javascript
import {useMemo} from 'react';
import {useFoo, formatB, Baz} from './lib';

export const Example = ({data}) => {
  let a;
  let b;

  if (data) {
    ({a, b} = data);
  }

  const foo = useFoo(a);
  const bar = useMemo(() => formatB(b), [b]);

  return <Baz foo={foo} bar={bar} />;
};

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Expected consistent kind for destructuring", labels: [LabeledSpan { label: Some("Expected consistent kind for destructuring"), span: Span { start: 155, end: 156 }, primary: true }], help: Some("Other places were `Reassign` but 'mutate? #t8$46[7:9]{reactive}' is const"), note: Some("This is an internal React Compiler error; the component or hook was not optimized"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Invariant") }, url: Some("https://github.com/oxc-project/oxc/issues/new/choose") } }

```
