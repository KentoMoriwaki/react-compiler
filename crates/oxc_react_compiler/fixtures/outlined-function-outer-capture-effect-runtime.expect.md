## Input

```javascript
// @compilationMode:"infer"
import { useEffect } from "react";

function createBridge(options) {
  const useBridge = () => {
    useEffect(() => {
      const sendReadyMessages = () => {
        const readyMessages = options?.onReady?.() ?? [];
        readyMessages.forEach((message) => console.log(message));
      };
      sendReadyMessages();
    }, []);
  };
  return { useBridge };
}

const { useBridge } = createBridge({ onReady: () => ["CHART_READY"] });

function Component() {
  useBridge();
  return <div>bridge</div>;
}

export const FIXTURE_ENTRYPOINT = {
  fn: Component,
  params: [{}],
};

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
// @compilationMode:"infer"
import { useEffect } from "react";
function createBridge(options) {
	const useBridge = () => {
		const $ = _c(2);
		let t0;
		let t1;
		if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
			t0 = () => {
				const sendReadyMessages = () => {
					const readyMessages = options?.onReady?.() ?? [];
					readyMessages.forEach(_temp);
				};
				sendReadyMessages();
			};
			t1 = [];
			$[0] = t0;
			$[1] = t1;
		} else {
			t0 = $[0];
			t1 = $[1];
		}
		useEffect(t0, t1);
	};
	return { useBridge };
}
const { useBridge } = createBridge({ onReady: () => ["CHART_READY"] });
function Component() {
	const $ = _c(1);
	useBridge();
	let t0;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		t0 = <div>bridge</div>;
		$[0] = t0;
	} else {
		t0 = $[0];
	}
	return t0;
}
export const FIXTURE_ENTRYPOINT = {
	fn: Component,
	params: [{}]
};
function _temp(message) {
	return console.log(message);
}

```
