## Input

```javascript
// A `try` that cannot throw inside a loop: the `catch` is pruned on every iteration.
function Component(props) {
  let x = 0;
  for (let i = 0; i < props.count; i++) {
    try {
      const unused = 1;
    } catch {
      x = i;
    }
  }
  return <div>{x}</div>;
}

export const FIXTURE_ENTRYPOINT = {
  fn: Component,
  params: [{count: 3}],
  sequentialRenders: [{count: 3}, {count: 0}],
};

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
// A `try` that cannot throw inside a loop: the `catch` is pruned on every iteration.
function Component(props) {
	const $ = _c(1);
	const x = 0;
	for (let i = 0; i < props.count; i++) {}
	let t0;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		t0 = <div>{x}</div>;
		$[0] = t0;
	} else {
		t0 = $[0];
	}
	return t0;
}
export const FIXTURE_ENTRYPOINT = {
	fn: Component,
	params: [{ count: 3 }],
	sequentialRenders: [{ count: 3 }, { count: 0 }]
};

```
