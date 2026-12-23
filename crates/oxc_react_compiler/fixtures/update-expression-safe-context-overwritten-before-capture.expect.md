## Input

```javascript
function useFoo() {
  let count = 0;
  let cb = () => count++;
  cb = () => null;
  const wrapper = () => cb();
  return wrapper;
}

export const FIXTURE_ENTRYPOINT = {
  fn: useFoo,
  params: [],
  isComponent: false,
};

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
function useFoo() {
	const $ = _c(1);
	let t0;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		let count = 0;
		let cb = () => count++;
		cb = _temp;
		t0 = () => cb();
		$[0] = t0;
	} else {
		t0 = $[0];
	}
	const wrapper = t0;
	return wrapper;
}
function _temp() {
	return null;
}
export const FIXTURE_ENTRYPOINT = {
	fn: useFoo,
	params: [],
	isComponent: false
};

```
