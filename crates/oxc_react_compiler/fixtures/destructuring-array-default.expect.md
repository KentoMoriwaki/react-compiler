## Input

```javascript
function Component(props) {
  const [[x] = ['default']] = props.y;
  return x;
}

const sproutInputs = [
  [{y:[]}],
  [{y:[[42]]}],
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
	const [t0] = props.y;
	let t1;
	if ($[0] !== t0) {
		t1 = t0 === undefined ? ["default"] : t0;
		$[0] = t0;
		$[1] = t1;
	} else {
		t1 = $[1];
	}
	const [x] = t1;
	return x;
}
const sproutInputs = [[{ y: [] }], [{ y: [[42]] }]];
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
