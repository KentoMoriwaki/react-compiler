## Input

```javascript
import {useEffect, useRef} from 'react';

// After `??` the compiler no longer knows that `target` is a ref. The effect
// reads `target.current` after the ref is attached, so the cache guard must not
// read it during render, while it is still null.
function Component({forwardedRef}) {
  const ownRef = useRef(null);
  const target = forwardedRef ?? ownRef;
  const report = () => {
    console.log(target.current.tagName);
  };
  useEffect(report);
  return <div ref={target} />;
}

export const FIXTURE_ENTRYPOINT = {
  fn: Component,
  params: [{forwardedRef: undefined}],
  sequentialRenders: [{forwardedRef: undefined}, {forwardedRef: undefined}],
};

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
import { useEffect, useRef } from "react";
// After `??` the compiler no longer knows that `target` is a ref. The effect
// reads `target.current` after the ref is attached, so the cache guard must not
// read it during render, while it is still null.
function Component(t0) {
	const $ = _c(4);
	const { forwardedRef } = t0;
	const ownRef = useRef(null);
	const target = forwardedRef ?? ownRef;
	let t1;
	if ($[0] !== target) {
		t1 = () => {
			console.log(target.current.tagName);
		};
		$[0] = target;
		$[1] = t1;
	} else {
		t1 = $[1];
	}
	const report = t1;
	useEffect(report);
	let t2;
	if ($[2] !== target) {
		t2 = <div ref={target} />;
		$[2] = target;
		$[3] = t2;
	} else {
		t2 = $[3];
	}
	return t2;
}
export const FIXTURE_ENTRYPOINT = {
	fn: Component,
	params: [{ forwardedRef: undefined }],
	sequentialRenders: [{ forwardedRef: undefined }, { forwardedRef: undefined }]
};

```
