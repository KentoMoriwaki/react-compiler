## Input

```javascript
function Foo(props) {
  // can't remove `unused` since it affects which properties are copied into `rest`
  const {unused, ...rest} = props.a;
  return rest;
}

const sproutInputs = [
  [{a:{unused:1,x:2,y:3}}],
  [{a:{unused:4,x:5}}],
];

export const FIXTURE_ENTRYPOINT = {
  fn: args => {
    "use no memo";
    return Foo(...args);
  },
  params: [sproutInputs[0]],
  sequentialRenders: [sproutInputs[0], sproutInputs[0], sproutInputs[1], sproutInputs[1], sproutInputs[0]],
};

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
function Foo(props) {
	const $ = _c(2);
	let rest;
	if ($[0] !== props.a) {
		const { unused, ...t0 } = props.a;
		rest = t0;
		$[0] = props.a;
		$[1] = rest;
	} else {
		rest = $[1];
	}
	return rest;
}
const sproutInputs = [[{ a: {
	unused: 1,
	x: 2,
	y: 3
} }], [{ a: {
	unused: 4,
	x: 5
} }]];
export const FIXTURE_ENTRYPOINT = {
	fn: (args) => {
		"use no memo";
		return Foo(...args);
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
