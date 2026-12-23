## Input

```javascript
let b = 1;

export default function MyApp() {
  const fn = () => {
    b = 2;
  };
  return foo(fn);
}

function foo(fn) {}

export const FIXTURE_ENTRYPOINT = {
  fn: MyApp,
  params: [],
};

```

## Error

```text
OxcDiagnostic { inner: OxcDiagnosticInner { message: "Cannot reassign variables declared outside of the component/hook", labels: [LabeledSpan { label: Some("`b` cannot be reassigned"), span: Span { start: 71, end: 72 }, primary: true }], help: Some("Variable `b` is declared outside of the component/hook. Reassigning this value during render is a side effect which can cause unpredictable behavior. If this variable is used in rendering, use useState instead. Otherwise, update it in an effect"), note: Some("React Compiler skipped optimizing this component or hook"), severity: Error, code: OxcCode { scope: Some("react-compiler"), number: Some("Globals") }, url: Some("https://react.dev/reference/eslint-plugin-react-hooks/lints/globals") } }

```
