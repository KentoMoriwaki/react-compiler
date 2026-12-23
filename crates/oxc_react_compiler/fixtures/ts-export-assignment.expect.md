## Input

```typescript
function useValue(value: number) {
  return [value + 1];
}

export = useValue;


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
function useValue(value) {
	const $ = _c(2);
	const t0 = value + 1;
	let t1;
	if ($[0] !== t0) {
		t1 = [t0];
		$[0] = t0;
		$[1] = t1;
	} else {
		t1 = $[1];
	}
	return t1;
}
export = useValue;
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
