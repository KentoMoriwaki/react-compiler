## Input

```javascript
// Calling `Date.now()` during render violates `react/purity`, but default
// compilation (`validateNoImpureFunctionsInRender: false`) must treat `>>>`
// operands as primitive just like `>>` and `<<` so `Date.now()` is recomputed
// on every render instead of cached behind a sentinel.
export function Countdown({ deadline }) {
  const isOpen = (Date.now() >>> 0) < deadline;
  return <span data-open={isOpen} />;
}

export const FIXTURE_ENTRYPOINT = {
  fn: Countdown,
  params: [{ deadline: 2000 }],
  sequentialRenders: [{ deadline: 2000 }, { deadline: 2000 }, { deadline: -1 }],
};

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
// Calling `Date.now()` during render violates `react/purity`, but default
// compilation (`validateNoImpureFunctionsInRender: false`) must treat `>>>`
// operands as primitive just like `>>` and `<<` so `Date.now()` is recomputed
// on every render instead of cached behind a sentinel.
export function Countdown(t0) {
	const $ = _c(2);
	const { deadline } = t0;
	const isOpen = Date.now() >>> 0 < deadline;
	let t1;
	if ($[0] !== isOpen) {
		t1 = <span data-open={isOpen} />;
		$[0] = isOpen;
		$[1] = t1;
	} else {
		t1 = $[1];
	}
	return t1;
}
export const FIXTURE_ENTRYPOINT = {
	fn: Countdown,
	params: [{ deadline: 2e3 }],
	sequentialRenders: [
		{ deadline: 2e3 },
		{ deadline: 2e3 },
		{ deadline: -1 }
	]
};

```
