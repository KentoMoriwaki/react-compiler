## Input

```javascript
function useFoo() {
  let count = 0;
  let cb = () => count++;
  const wrapper = () => cb();
  cb = () => null;
  return wrapper;
}


const sproutInputs = [
  [],
  [],
];
export const FIXTURE_ENTRYPOINT = {
  fn: args => {
    "use no memo";
    return useFoo()();
  },
  params: [sproutInputs[0]],
  sequentialRenders: [sproutInputs[0], sproutInputs[0], ...sproutInputs.slice(1), sproutInputs.at(-1), sproutInputs[0]],
};

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
function useFoo() {
	const $ = _c(1);
	let wrapper;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		let count = 0;
		let cb = () => count++;
		wrapper = () => cb();
		cb = _temp;
		$[0] = wrapper;
	} else {
		wrapper = $[0];
	}
	return wrapper;
}
function _temp() {
	return null;
}
const sproutInputs = [[], []];
export const FIXTURE_ENTRYPOINT = {
	fn: (args) => {
		"use no memo";
		return useFoo()();
	},
	params: [sproutInputs[0]],
	sequentialRenders: [
		sproutInputs[0],
		sproutInputs[0],
		...sproutInputs.slice(1),
		sproutInputs.at(-1),
		sproutInputs[0]
	]
};

```
