## Input

```javascript
function Component(props) {
  const FooContext = useContext(Foo);
  // This function should be memoized, but its mutable range is entangled
  // with the useContext call. We can't memoize hooks, therefore the
  // reactive scope around the hook + callback is pruned and we're left
  // w no memoization of the callback.
  //
  // Ideally we'd determine that this isn't called during render and can
  // therefore be considered "immutable" or otherwise safe to memoize
  // independently
  const onClick = () => {
    FooContext.current = true;
  };
  return <div onClick={onClick} />;
}

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "This value cannot be modified", labels: [LabeledSpan { label: Some("`FooContext` cannot be modified"), span: Span { start: 517, end: 527 }, primary: true }, LabeledSpan { label: Some("`FooContext` originates here"), span: Span { start: 36, end: 46 }, primary: false }], help: Some("Modifying a value returned from 'useContext()' is not allowed.\n\nHint: If this value is a Ref (value returned by `useRef()`), rename the variable to end in \"Ref\"."), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Immutability") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/immutability") } }

```
