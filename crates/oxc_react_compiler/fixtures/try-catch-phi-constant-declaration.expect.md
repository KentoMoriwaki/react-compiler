## Input

```jsx
export function Component() {
  let x = 0;
  try {
    const p = 'p';
    x = f(p);
  } catch {}
  return <div>{x}</div>;
}

```

## Code

```jsx
import { c as _c } from "react/compiler-runtime";
export function Component() {
	const $ = _c(2);
	let x = 0;
	try {
		let t0;
		if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
			t0 = f("p");
			$[0] = t0;
		} else {
			t0 = $[0];
		}
		x = t0;
	} catch {}
	let t0;
	if ($[1] === Symbol.for("react.memo_cache_sentinel")) {
		t0 = <div>{x}</div>;
		$[1] = t0;
	} else {
		t0 = $[1];
	}
	return t0;
}

```
