## Input

```javascript
import {Stringify} from 'shared-runtime';

// A logical assignment to a variable a closure captures, and one nested in
// another value block.
function Component({value, flag}) {
  let cached = value;
  const read = () => cached;
  cached ??= 'fallback';
  let label = value;
  const result = flag ? (label ||= 'default') : 'none';
  return <Stringify cached={read()} label={label} result={result} />;
}

export const FIXTURE_ENTRYPOINT = {
  fn: Component,
  params: [{value: null, flag: true}],
};

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
import { Stringify } from "shared-runtime";
// A logical assignment to a variable a closure captures, and one nested in
// another value block.
function Component(t0) {
	const $ = _c(11);
	const { value, flag } = t0;
	let T0;
	let label;
	let result;
	let t1;
	if ($[0] !== flag || $[1] !== value) {
		let cached = value;
		const read = () => cached;
		cached ?? (cached = "fallback");
		label = value;
		result = flag ? label || (label = "default") : "none";
		T0 = Stringify;
		t1 = read();
		$[0] = flag;
		$[1] = value;
		$[2] = T0;
		$[3] = label;
		$[4] = result;
		$[5] = t1;
	} else {
		T0 = $[2];
		label = $[3];
		result = $[4];
		t1 = $[5];
	}
	let t2;
	if ($[6] !== T0 || $[7] !== label || $[8] !== result || $[9] !== t1) {
		t2 = <T0 cached={t1} label={label} result={result} />;
		$[6] = T0;
		$[7] = label;
		$[8] = result;
		$[9] = t1;
		$[10] = t2;
	} else {
		t2 = $[10];
	}
	return t2;
}
export const FIXTURE_ENTRYPOINT = {
	fn: Component,
	params: [{
		value: null,
		flag: true
	}]
};

```
