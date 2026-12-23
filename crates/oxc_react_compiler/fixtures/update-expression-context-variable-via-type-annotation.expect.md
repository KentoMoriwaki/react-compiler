## Input

```javascript
// @flow @compilationMode(infer)
function Component(props: {data: Array<[string, mixed]>}) {
  let id = 0;
  for (const [key, value] of props.data) {
    const item = {
      key,
      id: '' + id++,
    };
  }
  const getIndex = ((): ((id: string) => number) => {
    return (id: string): number => 0;
  })();
  return <div />;
}

export const FIXTURE_ENTRYPOINT = {
  fn: Component,
  params: [{ data: [["a", 1], ["b", 2]] }],
};

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
// @flow @compilationMode(infer)
function Component(props) {
	const $ = _c(1);
	for (const [key, value] of props.data) {}
	let t0;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		t0 = <div />;
		$[0] = t0;
	} else {
		t0 = $[0];
	}
	return t0;
}
export const FIXTURE_ENTRYPOINT = {
	fn: Component,
	params: [{ data: [["a", 1], ["b", 2]] }]
};

```
