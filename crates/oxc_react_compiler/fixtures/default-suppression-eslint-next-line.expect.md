## Input

```javascript
function Component({ value }) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const doubled = value * 2;
  return <div>{doubled}</div>;
}

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
function Component(t0) {
	const $ = _c(2);
	const { value } = t0;
	const doubled = value * 2;
	let t1;
	if ($[0] !== doubled) {
		t1 = <div>{doubled}</div>;
		$[0] = doubled;
		$[1] = t1;
	} else {
		t1 = $[1];
	}
	return t1;
}

```
