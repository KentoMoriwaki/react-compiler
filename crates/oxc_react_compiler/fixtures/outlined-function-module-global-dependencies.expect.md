## Input

```javascript
// @compilationMode:"infer"
import { useEffect } from "react";
import { notify } from "./notify";

const useBridge = function () {
  useEffect(() => {
    notify(window.location.href);
  }, []);
};

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
// @compilationMode:"infer"
import { useEffect } from "react";
import { notify } from "./notify";
const useBridge = function() {
	const $ = _c(1);
	let t0;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		t0 = [];
		$[0] = t0;
	} else {
		t0 = $[0];
	}
	useEffect(_temp, t0);
};
function _temp() {
	notify(window.location.href);
}

```
