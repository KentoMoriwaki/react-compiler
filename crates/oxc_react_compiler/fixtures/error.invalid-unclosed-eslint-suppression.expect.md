## Input

```javascript
// Note: Everything below this is sketchy @validateExhaustiveMemoizationDependencies:false
/* eslint-disable react-hooks/rules-of-hooks */
function lowercasecomponent() {
  'use forget';
  const x = [];
  return <div>{x}</div>;
}

function Haunted() {
  return <div>This entire file is haunted oOoOo</div>;
}

function CrimesAgainstReact() {
  let x = React.useMemo(async () => {
    await a;
  }, []);

  class MyAmazingInnerComponent {
    render() {
      return <div>Why would you do this</div>;
    }
  }

  // Note: This shouldn't reset the eslint suppression to just this line
  // eslint-disable-next-line react-hooks/rules-of-hooks
  return <MyAmazingInnerComponent />;
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "React rule suppression prevents optimization", labels: [LabeledSpan { label: Some("Found React rule suppression"), span: Span { start: 91, end: 138 }, primary: true }], help: Some("Remove the suppression and address the reported React rule violation"), note: Some("React Compiler has skipped optimizing this component because one or more React ESLint rules were disabled. React Compiler only works when your components follow all the rules of React, disabling them may result in unexpected or incorrect behavior. Found suppression `eslint-disable react-hooks/rules-of-hooks`"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Suppression") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks") } }

```
