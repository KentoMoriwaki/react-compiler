## Input

```jsx
import { useMemo } from 'react';
export function useParsed(json) {
  return useMemo(() => {
    let result = 0;
    try {
      result = json ? f(json) : null;
    } catch {}
    return result;
  }, [json]);
}

```

## Code

```jsx
import { c as _c } from "react/compiler-runtime";
import { useMemo } from "react";
export function useParsed(json) {
	const $ = _c(2);
	let result = 0;
	try {
		let t0;
		if ($[0] !== json) {
			t0 = json ? f(json) : null;
			$[0] = json;
			$[1] = t0;
		} else {
			t0 = $[1];
		}
		result = t0;
	} catch {}
	return result;
}

```
