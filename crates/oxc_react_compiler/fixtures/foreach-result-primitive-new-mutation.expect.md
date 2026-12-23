## Input

```jsx
// @enableNewMutationAliasingModel
function Component() {
  const value = [1].forEach(x => x); return {value};
}

export const FIXTURE_ENTRYPOINT = {
  fn: Component,
  params: [{}],
};

```

## Code

```jsx
import { c as _c } from "react/compiler-runtime";
// @enableNewMutationAliasingModel
function Component() {
	const $ = _c(1);
	const value = [1].forEach(_temp);
	let t0;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		t0 = { value };
		$[0] = t0;
	} else {
		t0 = $[0];
	}
	return t0;
}
function _temp(x) {
	return x;
}
export const FIXTURE_ENTRYPOINT = {
	fn: Component,
	params: [{}]
};

```
