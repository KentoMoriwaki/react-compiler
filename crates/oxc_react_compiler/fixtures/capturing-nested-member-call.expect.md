## Input

```javascript
function component(a) {
  let z = {a: {a}};
  let x = function () {
    z.a.a();
  };
  return z;
}

const sproutInputs = [
  [1],
  [11],
];

export const FIXTURE_ENTRYPOINT = {
  fn: args => {
    "use no memo";
    return component(...args);
  },
  params: [sproutInputs[0]],
  sequentialRenders: [sproutInputs[0], sproutInputs[0], sproutInputs[1], sproutInputs[1], sproutInputs[0]],
};

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
function component(a) {
	const $ = _c(2);
	let t0;
	if ($[0] !== a) {
		t0 = { a: { a } };
		$[0] = a;
		$[1] = t0;
	} else {
		t0 = $[1];
	}
	const z = t0;
	return z;
}
const sproutInputs = [[1], [11]];
export const FIXTURE_ENTRYPOINT = {
	fn: (args) => {
		"use no memo";
		return component(...args);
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
