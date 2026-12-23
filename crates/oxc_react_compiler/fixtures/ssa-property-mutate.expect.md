## Input

```javascript
function foo() {
  const x = [];
  const y = {};
  y.x = x;
  mutate(y);
  return y;
}

import {mutate} from 'shared-runtime';
const sproutInputs = [
  [],
  [],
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
function foo() {
	const $ = _c(1);
	let y;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		const x = [];
		y = {};
		y.x = x;
		mutate(y);
		$[0] = y;
	} else {
		y = $[0];
	}
	return y;
}
import { mutate } from "shared-runtime";
const sproutInputs = [[], []];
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
