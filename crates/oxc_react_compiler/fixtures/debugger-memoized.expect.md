## Input

```javascript
function Component(props) {
  const x = [];
  debugger;
  x.push(props.value);
  return x;
}

const sproutInputs = [
  [{"value":1}],
  [{"value":11}],
];

export const FIXTURE_ENTRYPOINT = {
  fn: args => {
    "use no memo";
    return Component(...args);
  },
  params: [sproutInputs[0]],
  sequentialRenders: [sproutInputs[0], sproutInputs[0], sproutInputs[1], sproutInputs[1], sproutInputs[0]],
};

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
function Component(props) {
	const $ = _c(2);
	let x;
	if ($[0] !== props.value) {
		x = [];
		debugger;
		x.push(props.value);
		$[0] = props.value;
		$[1] = x;
	} else {
		x = $[1];
	}
	return x;
}
const sproutInputs = [[{ "value": 1 }], [{ "value": 11 }]];
export const FIXTURE_ENTRYPOINT = {
	fn: (args) => {
		"use no memo";
		return Component(...args);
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
