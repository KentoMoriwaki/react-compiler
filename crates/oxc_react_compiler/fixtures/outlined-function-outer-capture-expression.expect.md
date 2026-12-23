## Input

```javascript
// @compilationMode:"infer"
import { useEffect } from "react";

function createBridge(options) {
  const useBridge = function () {
    useEffect(() => options?.onReady?.(), []);
  };
  return useBridge;
}


const sproutInputs = [[{
  onReady: () => {
    "use no memo";

    return console.log("first");
  }
}], [{
  onReady: () => {
    "use no memo";

    return console.log("second");
  }
}]];
export const FIXTURE_ENTRYPOINT = {
  fn: args => {
    "use no memo";
    return createBridge(...args)();
  },
  params: [sproutInputs[0]],
  sequentialRenders: [sproutInputs[0], sproutInputs[0], ...sproutInputs.slice(1), sproutInputs.at(-1), sproutInputs[0]],
};

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
// @compilationMode:"infer"
import { useEffect } from "react";
function createBridge(options) {
	const useBridge = function() {
		const $ = _c(2);
		let t0;
		let t1;
		if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
			t0 = () => options?.onReady?.();
			t1 = [];
			$[0] = t0;
			$[1] = t1;
		} else {
			t0 = $[0];
			t1 = $[1];
		}
		useEffect(t0, t1);
	};
	return useBridge;
}
const sproutInputs = [[{ onReady: () => {
	"use no memo";
	return console.log("first");
} }], [{ onReady: () => {
	"use no memo";
	return console.log("second");
} }]];
export const FIXTURE_ENTRYPOINT = {
	fn: (args) => {
		"use no memo";
		return createBridge(...args)();
	},
	params: [sproutInputs[0]],
	sequentialRenders: [
		sproutInputs[0],
		sproutInputs[0],
		...sproutInputs.slice(1),
		sproutInputs.at(-1),
		sproutInputs[0]
	]
};

```
