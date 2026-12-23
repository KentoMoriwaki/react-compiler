## Input

```javascript
function foo(cond) {
  let items = [];
  for (const item of items) {
    let y = 0;
    if (cond) {
      y = 1;
    }
  }
  return items;
}

const sproutInputs = [
  [true],
  [false],
];

export const FIXTURE_ENTRYPOINT = {
  fn: args => {
    "use no memo";
    return foo(...args);
  },
  params: [sproutInputs[0]],
  sequentialRenders: [sproutInputs[0], sproutInputs[0], sproutInputs[1], sproutInputs[1], sproutInputs[0]],
};

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
function foo(cond) {
	const $ = _c(1);
	let t0;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		t0 = [];
		$[0] = t0;
	} else {
		t0 = $[0];
	}
	const items = t0;
	for (const item of items) {
		if (cond) {}
	}
	return items;
}
const sproutInputs = [[true], [false]];
export const FIXTURE_ENTRYPOINT = {
	fn: (args) => {
		"use no memo";
		return foo(...args);
	},
	params: [sproutInputs[0]],
	sequentialRenders: [
		sproutInputs[0],
		sproutInputs[0],
		sproutInputs[1],
		sproutInputs[1],
		sproutInputs[0]
	]
};

```
