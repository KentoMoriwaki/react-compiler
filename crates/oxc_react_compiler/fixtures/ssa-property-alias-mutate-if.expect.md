## Input

```javascript
function foo(a) {
  const x = {};
  if (a) {
    let y = {};
    x.y = y;
  } else {
    let z = {};
    x.z = z;
  }
  mutate(x);
  return x;
}

import {mutate} from 'shared-runtime';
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
  sequentialRenders: [sproutInputs[0], sproutInputs[0], ...sproutInputs.slice(1), sproutInputs.at(-1), sproutInputs[0]],
};

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
function foo(a) {
	const $ = _c(2);
	let x;
	if ($[0] !== a) {
		x = {};
		if (a) {
			const y = {};
			x.y = y;
		} else {
			const z = {};
			x.z = z;
		}
		mutate(x);
		$[0] = a;
		$[1] = x;
	} else {
		x = $[1];
	}
	return x;
}
import { mutate } from "shared-runtime";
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
		...sproutInputs.slice(1),
		sproutInputs.at(-1),
		sproutInputs[0]
	]
};

```
