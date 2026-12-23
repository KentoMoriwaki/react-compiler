## Input

```typescript
import lib = require('shared-runtime');

function useValue(value: number) {
  return lib.identity(value);
}


const sproutInputs = [
  [1],
  [2],
];
export const FIXTURE_ENTRYPOINT = {
  fn: args => {
    "use no memo";
    return useValue(args[0]);
  },
  params: [sproutInputs[0]],
  sequentialRenders: [sproutInputs[0], sproutInputs[0], ...sproutInputs.slice(1), sproutInputs.at(-1), sproutInputs[0]],
};

```

## Code

```typescript
import { c as _c } from "react/compiler-runtime";
import lib = require("shared-runtime");
function useValue(value) {
	const $ = _c(2);
	let t0;
	if ($[0] !== value) {
		t0 = lib.identity(value);
		$[0] = value;
		$[1] = t0;
	} else {
		t0 = $[1];
	}
	return t0;
}
const sproutInputs = [[1], [2]];
export const FIXTURE_ENTRYPOINT = {
	fn: (args) => {
		"use no memo";
		return useValue(args[0]);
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
