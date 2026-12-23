## Input

```javascript
function foo(props) {
  let {x} = {x: []};
  x.push(props.bar);
  if (props.cond) {
    ({x} = {x: {}});
    ({x} = {x: []});
    x.push(props.foo);
  }
  return x;
}

const sproutInputs = [
  [{"bar":1,"cond":false,"foo":3}],
  [{"bar":11,"cond":true,"foo":13}],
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
function foo(props) {
	const $ = _c(4);
	let x;
	if ($[0] !== props.bar) {
		({x} = { x: [] });
		x.push(props.bar);
		$[0] = props.bar;
		$[1] = x;
	} else {
		x = $[1];
	}
	if (props.cond) {
		if ($[2] !== props.foo) {
			({x} = { x: [] });
			x.push(props.foo);
			$[2] = props.foo;
			$[3] = x;
		} else {
			x = $[3];
		}
	}
	return x;
}
const sproutInputs = [[{
	"bar": 1,
	"cond": false,
	"foo": 3
}], [{
	"bar": 11,
	"cond": true,
	"foo": 13
}]];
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
