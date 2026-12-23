## Input

```typescript
// @validatePreserveExistingMemoizationGuarantees
import {useCallback} from 'react';

function useHook(maybeRef) {
  return useCallback(() => {
    return [maybeRef.current];
  }, [maybeRef]);
}


const sproutInputs = [
  [{current:1}],
  [{current:2}],
];
export const FIXTURE_ENTRYPOINT = {
  fn: args => {
    "use no memo";
    return useHook(args[0])();
  },
  params: [sproutInputs[0]],
  sequentialRenders: [sproutInputs[0], sproutInputs[0], ...sproutInputs.slice(1), sproutInputs.at(-1), sproutInputs[0]],
};

```

## Code

```typescript
import { c as _c } from "react/compiler-runtime";
// @validatePreserveExistingMemoizationGuarantees
import { useCallback } from "react";
function useHook(maybeRef) {
	const $ = _c(2);
	let t0;
	if ($[0] !== maybeRef) {
		t0 = () => [maybeRef.current];
		$[0] = maybeRef;
		$[1] = t0;
	} else {
		t0 = $[1];
	}
	return t0;
}
const sproutInputs = [[{ current: 1 }], [{ current: 2 }]];
export const FIXTURE_ENTRYPOINT = {
	fn: (args) => {
		"use no memo";
		return useHook(args[0])();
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
