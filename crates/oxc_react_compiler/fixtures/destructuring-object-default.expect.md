## Input

```javascript
function Component(props) {
  const {x: {y} = {y: 'default'}} = props.y;
  return y;
}

const sproutInputs = [
  [{y:{}}],
  [{y:{x:{y:42}}}],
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
	const { x: t0 } = props.y;
	let t1;
	if ($[0] !== t0) {
		t1 = t0 === undefined ? { y: "default" } : t0;
		$[0] = t0;
		$[1] = t1;
	} else {
		t1 = $[1];
	}
	const { y } = t1;
	return y;
}
const sproutInputs = [[{ y: {} }], [{ y: { x: { y: 42 } } }]];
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
