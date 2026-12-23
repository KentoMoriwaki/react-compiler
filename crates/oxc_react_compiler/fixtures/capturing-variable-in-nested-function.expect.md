## Input

```javascript
function component(a) {
  let z = {a};
  let x = function () {
    (function () {
      console.log(z);
    })();
  };
  return x;
}

const sproutInputs = [
  [1],
  [11],
];

export const FIXTURE_ENTRYPOINT = {
  fn: args => {
    "use no memo";
    return component(...args)();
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
		const z = { a };
		t0 = function() {
			(function() {
				console.log(z);
			})();
		};
		$[0] = a;
		$[1] = t0;
	} else {
		t0 = $[1];
	}
	const x = t0;
	return x;
}
const sproutInputs = [[1], [11]];
export const FIXTURE_ENTRYPOINT = {
	fn: (args) => {
		"use no memo";
		return component(...args)();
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
