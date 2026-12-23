## Input

```javascript
import {useState} from 'react';
function Component(props) {
  const [x, setX] = useState(null);

  const onChange = e => {
    let x = null; // intentionally shadow the original x
    setX(currentX => currentX + x); // intentionally refer to shadowed x
  };

  return <input value={x} onChange={onChange} />;
}

const sproutInputs = [
  [{}],
  [{value:1}],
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
import { useState } from "react";
function Component(props) {
	const $ = _c(3);
	const [x, setX] = useState(null);
	let t0;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		t0 = (e) => {
			setX(_temp);
		};
		$[0] = t0;
	} else {
		t0 = $[0];
	}
	const onChange = t0;
	let t1;
	if ($[1] !== x) {
		t1 = <input value={x} onChange={onChange} />;
		$[1] = x;
		$[2] = t1;
	} else {
		t1 = $[2];
	}
	return t1;
}
function _temp(currentX) {
	return currentX + null;
}
const sproutInputs = [[{}], [{ value: 1 }]];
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
