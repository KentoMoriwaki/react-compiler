## Input

```javascript
// @validateNoImpureFunctionsInRender @validateNoCapitalizedCalls
import { useMemo } from 'react';

function Component() {
  const getDate = useMemo(() => {
    // Date construction with an argument is pure during render.
    const initial = new Date(0);
    let cached;
    return () => {
      // These calls run in the returned handler, not during render.
      SomeFunc();
      return (cached ??= { initial, current: new Date() });
    };
  }, []);
  return <button onClick={getDate}>Read date</button>;
}

export const FIXTURE_ENTRYPOINT = {
  fn: Component,
  params: [],
  sequentialRenders: [{}, {}],
};

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
// @validateNoImpureFunctionsInRender @validateNoCapitalizedCalls
import { useMemo } from "react";
function Component() {
	const $ = _c(2);
	let t0;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		t0 = _temp();
		$[0] = t0;
	} else {
		t0 = $[0];
	}
	const getDate = t0;
	let t1;
	if ($[1] === Symbol.for("react.memo_cache_sentinel")) {
		t1 = <button onClick={getDate}>Read date</button>;
		$[1] = t1;
	} else {
		t1 = $[1];
	}
	return t1;
}
function _temp() {
	const initial = new Date(0);
	let cached;
	return () => {
		SomeFunc();
		return cached ?? (cached = {
			initial,
			current: new Date()
		});
	};
}
export const FIXTURE_ENTRYPOINT = {
	fn: Component,
	params: [],
	sequentialRenders: [{}, {}]
};

```
