## Input

```javascript
// The `try` body cannot throw, so the `catch` is pruned and `x` is always `0`.
export function Component() {
  let x = 0;
  try {
    const unused = 1;
  } catch {
    x = 2;
  }
  return <div>{x}</div>;
}

export const FIXTURE_ENTRYPOINT = {
  fn: Component,
  params: [{}],
};

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
// The `try` body cannot throw, so the `catch` is pruned and `x` is always `0`.
export function Component() {
	const $ = _c(1);
	const x = 0;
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
	params: [{}]
};

```
