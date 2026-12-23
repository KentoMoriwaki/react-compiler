## Input

```javascript
function useFoo() {
  let count = 0;
  let cb = () => null;
  const result = cb;
  [0].map(() => cb);
  cb = () => count++;
  return result;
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
	let result;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		let count = 0;
		let cb = _temp;
		result = cb;
		[0].map(() => cb);
		cb = () => count++;
		$[0] = result;
	} else {
		result = $[0];
	}
	return result;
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
