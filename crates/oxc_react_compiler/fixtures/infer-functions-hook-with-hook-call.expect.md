## Input

```javascript
// @compilationMode:"infer"
function useStateValue(props) {
  const [state, _] = useState(null);
  return [state];
}

import {useState} from 'react';
const sproutInputs = [
  [{}],
  [{}],
];
export const FIXTURE_ENTRYPOINT = {
  fn: args => {
    "use no memo";
    return useStateValue(args[0]);
  },
  params: [sproutInputs[0]],
  sequentialRenders: [sproutInputs[0], sproutInputs[0], ...sproutInputs.slice(1), sproutInputs.at(-1), sproutInputs[0]],
};

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
// @compilationMode:"infer"
function useStateValue(props) {
	const $ = _c(2);
	const [state] = useState(null);
	let t0;
	if ($[0] !== state) {
		t0 = [state];
		$[0] = state;
		$[1] = t0;
	} else {
		t0 = $[1];
	}
	return t0;
}
import { useState } from "react";
const sproutInputs = [[{}], [{}]];
export const FIXTURE_ENTRYPOINT = {
	fn: (args) => {
		"use no memo";
		return useStateValue(args[0]);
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
