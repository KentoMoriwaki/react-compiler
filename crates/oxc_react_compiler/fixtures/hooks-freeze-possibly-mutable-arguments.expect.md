## Input

```javascript
function Component(props) {
  const cond = props.cond;
  const x = props.x;
  let a;
  if (cond) {
    a = x;
  } else {
    a = [];
  }
  useFreeze(a); // should freeze, value *may* be mutable
  useFreeze(a); // should be readonly
  call(a); // should be readonly
  return a;
}

function useFreeze(x) {}
function call(x) {}


const sproutInputs = [
  [{cond:true,x:[1]}],
  [{cond:false,x:[2]}],
];
export const FIXTURE_ENTRYPOINT = {
  fn: args => {
    "use no memo";
    return Component(...args);
  },
  params: [sproutInputs[0]],
  sequentialRenders: [sproutInputs[0], sproutInputs[0], ...sproutInputs.slice(1), sproutInputs.at(-1), sproutInputs[0]],
};

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
function Component(props) {
	const $ = _c(1);
	const cond = props.cond;
	const x = props.x;
	let a;
	if (cond) {
		a = x;
	} else {
		let t0;
		if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
			t0 = [];
			$[0] = t0;
		} else {
			t0 = $[0];
		}
		a = t0;
	}
	useFreeze(a);
	useFreeze(a);
	call(a);
	return a;
}
function useFreeze(x) {}
function call(x) {}
const sproutInputs = [[{
	cond: true,
	x: [1]
}], [{
	cond: false,
	x: [2]
}]];
export const FIXTURE_ENTRYPOINT = {
	fn: (args) => {
		"use no memo";
		return Component(...args);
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
