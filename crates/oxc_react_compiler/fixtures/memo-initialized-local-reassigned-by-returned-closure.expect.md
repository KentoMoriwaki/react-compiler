## Input

```javascript
// @validateNoFreezingKnownMutableFunctions
import { useMemo, useSyncExternalStore } from 'react';

const subscribe = () => () => {};
const serverSnapshot = () => false;

export function useValue(read) {
  const getSnapshot = useMemo(() => {
    let cached = null;
    return () => cached ?? (cached = read());
  }, [read]);
  return useSyncExternalStore(subscribe, getSnapshot, serverSnapshot);
}

const first = () => {
  'use no memo';
  return { value: 1 };
};
const second = () => {
  'use no memo';
  return { value: 2 };
};
export const FIXTURE_ENTRYPOINT = {
  fn: read => {
    'use no memo';
    return useValue(read);
  },
  params: [first],
  sequentialRenders: [first, first, second, second, first],
};

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
// @validateNoFreezingKnownMutableFunctions
import { useMemo, useSyncExternalStore } from "react";
const subscribe = () => {
	return _temp;
};
const serverSnapshot = () => {
	return false;
};
export function useValue(read) {
	const $ = _c(2);
	let t0;
	if ($[0] !== read) {
		t0 = (() => {
			let cached = null;
			return () => cached ?? (cached = read());
		})();
		$[0] = read;
		$[1] = t0;
	} else {
		t0 = $[1];
	}
	const getSnapshot = t0;
	return useSyncExternalStore(subscribe, getSnapshot, serverSnapshot);
}
const first = () => {
	"use no memo";
	return { value: 1 };
};
const second = () => {
	"use no memo";
	return { value: 2 };
};
export const FIXTURE_ENTRYPOINT = {
	fn: (read) => {
		"use no memo";
		return useValue(read);
	},
	params: [first],
	sequentialRenders: [
		first,
		first,
		second,
		second,
		first
	]
};
function _temp() {}

```
