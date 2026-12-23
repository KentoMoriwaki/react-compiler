## Input

```javascript
// @skip
// Unsupported input

// Valid because hooks can be used in anonymous function arguments to
// React.memo.
const MemoizedFunction = React.memo(props => {
  useHook();
  return <button {...props} />;
});

import {useHook} from 'shared-runtime';
const sproutInputs = [
  [],
  [],
];
export const FIXTURE_ENTRYPOINT = {
  fn: args => {
    "use no memo";
    return React.createElement(MemoizedFunction, args[0]);
  },
  params: [sproutInputs[0]],
  sequentialRenders: [sproutInputs[0], sproutInputs[0], ...sproutInputs.slice(1), sproutInputs.at(-1), sproutInputs[0]],
};

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
// @skip
// Unsupported input
// Valid because hooks can be used in anonymous function arguments to
// React.memo.
const MemoizedFunction = React.memo((props) => {
	const $ = _c(2);
	useHook();
	let t0;
	if ($[0] !== props) {
		t0 = <button {...props} />;
		$[0] = props;
		$[1] = t0;
	} else {
		t0 = $[1];
	}
	return t0;
});
import { useHook } from "shared-runtime";
const sproutInputs = [[], []];
export const FIXTURE_ENTRYPOINT = {
	fn: (args) => {
		"use no memo";
		return React.createElement(MemoizedFunction, args[0]);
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
