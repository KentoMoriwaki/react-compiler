## Input

```javascript
import {applyCallbackAndReturnPrimitive} from 'ReactCompilerNoAliasTest';

function Component() {
  let count = 0;
  const result = applyCallbackAndReturnPrimitive(() => () => count++);
  return result;
}

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
import { applyCallbackAndReturnPrimitive } from "ReactCompilerNoAliasTest";
function Component() {
	const $ = _c(1);
	let t0;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		let count = 0;
		t0 = applyCallbackAndReturnPrimitive(() => () => count++);
		$[0] = t0;
	} else {
		t0 = $[0];
	}
	const result = t0;
	return result;
}

```
