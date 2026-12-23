## Input

```javascript
import {Stringify, useIdentity} from 'shared-runtime';

// A function declaration is initialized on scope entry, so capturing it in a
// callback before its declaration does not access it before initialization.
function Component({value}) {
  const callback = useIdentity(() => format());
  function format() {
    return `value: ${value}`;
  }
  return <Stringify callback={callback} format={format} shouldInvokeFns={true} />;
}

export const FIXTURE_ENTRYPOINT = {
  fn: Component,
  params: [{value: 1}],
  sequentialRenders: [{value: 1}, {value: 1}, {value: 2}],
};

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
import { Stringify, useIdentity } from "shared-runtime";
// A function declaration is initialized on scope entry, so capturing it in a
// callback before its declaration does not access it before initialization.
function Component(t0) {
	const $ = _c(3);
	const { value } = t0;
	const callback = useIdentity(() => format());
	function format() {
		return `value: ${value}`;
	}
	let t1;
	if ($[0] !== callback || $[1] !== format) {
		t1 = <Stringify callback={callback} format={format} shouldInvokeFns={true} />;
		$[0] = callback;
		$[1] = format;
		$[2] = t1;
	} else {
		t1 = $[2];
	}
	return t1;
}
export const FIXTURE_ENTRYPOINT = {
	fn: Component,
	params: [{ value: 1 }],
	sequentialRenders: [
		{ value: 1 },
		{ value: 1 },
		{ value: 2 }
	]
};

```
