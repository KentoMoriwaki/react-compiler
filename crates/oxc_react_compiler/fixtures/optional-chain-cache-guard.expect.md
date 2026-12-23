## Input

```jsx
// A memo block guarded only by a short-circuited optional prefix can hide a `TypeError`: for
// `obj?.a.b(getArg())`, rendering with `obj = undefined` caches `undefined`, and rendering again
// with `obj = {}` would reuse it because `obj?.a` is still `undefined`, while the original throws
// reading `.b`. The guard must re-evaluate the chain far enough to throw at the same point.

// `.b` is read whenever `obj` is not nullish, so `obj?.a.b` is guarded too.
export function StaticContinuation({ obj, getArg }) {
  return <span>{obj?.a.b(getArg())}</span>;
}

// A computed continuation is not a property path, so the guard keeps the whole object.
export function ComputedContinuation({ obj, getKey, getArg }) {
  return <span>{obj?.a[getKey()]?.(getArg())}</span>;
}

export function OptionalCallContinuation({ obj, getArg }) {
  return <span>{obj?.a.b?.(getArg()).c}</span>;
}

export function NestedContinuation({ obj, getArg }) {
  return <span>{obj.inner?.a.b(getArg())}</span>;
}

// A fully optional chain never throws on a short-circuit, so the prefix `obj?.a` is enough.
export function FullyOptional({ obj, getArg }) {
  return <span>{obj?.a?.b(getArg())}</span>;
}

// Conditionally evaluated chains cannot hoist a throwing read above the condition, so the
// dependency is truncated before its last optional link.
export function ConditionalContinuation({ obj, getArg }) {
  return <span>{getArg() ? obj?.a.b(getArg()) : null}</span>;
}

export function ConditionalNestedContinuation({ obj, getArg }) {
  return <span>{getArg() ? obj?.a?.b.c(getArg()) : null}</span>;
}

export function ConditionalOptionalCall({ obj, getArg }) {
  return <span>{getArg() ? obj?.a.b?.(getArg()).c : null}</span>;
}

export function ConditionalComputedContinuation({ obj, getKey, getArg }) {
  return <span>{getArg() ? obj?.a[getKey()]?.(getArg()) : null}</span>;
}

export function ConditionalFullyOptional({ obj, getArg }) {
  return <span>{getArg() ? obj?.a?.b(getArg()) : null}</span>;
}


const sproutInputs = [[{
  obj: null,
  getArg: () => {
    "use no memo";

    return 1;
  }
}], [{
  obj: {
    a: {
      b: v => {
        "use no memo";

        return v + 1;
      }
    }
  },
  getArg: () => {
    "use no memo";

    return 2;
  }
}]];
export const FIXTURE_ENTRYPOINT = {
  fn: args => {
    "use no memo";
    return StaticContinuation(...args);
  },
  params: [sproutInputs[0]],
  sequentialRenders: [sproutInputs[0], sproutInputs[0], ...sproutInputs.slice(1), sproutInputs.at(-1), sproutInputs[0]],
};

```

## Code

```jsx
import { c as _c } from "react/compiler-runtime";
// A memo block guarded only by a short-circuited optional prefix can hide a `TypeError`: for
// `obj?.a.b(getArg())`, rendering with `obj = undefined` caches `undefined`, and rendering again
// with `obj = {}` would reuse it because `obj?.a` is still `undefined`, while the original throws
// reading `.b`. The guard must re-evaluate the chain far enough to throw at the same point.
// `.b` is read whenever `obj` is not nullish, so `obj?.a.b` is guarded too.
export function StaticContinuation(t0) {
	const $ = _c(6);
	const { obj, getArg } = t0;
	let t1;
	if ($[0] !== getArg || $[1] !== obj?.a || $[2] !== obj?.a.b) {
		t1 = obj?.a.b(getArg());
		$[0] = getArg;
		$[1] = obj?.a;
		$[2] = obj?.a.b;
		$[3] = t1;
	} else {
		t1 = $[3];
	}
	let t2;
	if ($[4] !== t1) {
		t2 = <span>{t1}</span>;
		$[4] = t1;
		$[5] = t2;
	} else {
		t2 = $[5];
	}
	return t2;
}
// A computed continuation is not a property path, so the guard keeps the whole object.
export function ComputedContinuation(t0) {
	const $ = _c(6);
	const { obj, getKey, getArg } = t0;
	let t1;
	if ($[0] !== getArg || $[1] !== getKey || $[2] !== obj) {
		t1 = obj?.a[getKey()]?.(getArg());
		$[0] = getArg;
		$[1] = getKey;
		$[2] = obj;
		$[3] = t1;
	} else {
		t1 = $[3];
	}
	let t2;
	if ($[4] !== t1) {
		t2 = <span>{t1}</span>;
		$[4] = t1;
		$[5] = t2;
	} else {
		t2 = $[5];
	}
	return t2;
}
export function OptionalCallContinuation(t0) {
	const $ = _c(6);
	const { obj, getArg } = t0;
	let t1;
	if ($[0] !== getArg || $[1] !== obj?.a || $[2] !== obj?.a.b) {
		t1 = obj?.a.b?.(getArg()).c;
		$[0] = getArg;
		$[1] = obj?.a;
		$[2] = obj?.a.b;
		$[3] = t1;
	} else {
		t1 = $[3];
	}
	let t2;
	if ($[4] !== t1) {
		t2 = <span>{t1}</span>;
		$[4] = t1;
		$[5] = t2;
	} else {
		t2 = $[5];
	}
	return t2;
}
export function NestedContinuation(t0) {
	const $ = _c(6);
	const { obj, getArg } = t0;
	let t1;
	if ($[0] !== getArg || $[1] !== obj.inner?.a || $[2] !== obj.inner?.a.b) {
		t1 = obj.inner?.a.b(getArg());
		$[0] = getArg;
		$[1] = obj.inner?.a;
		$[2] = obj.inner?.a.b;
		$[3] = t1;
	} else {
		t1 = $[3];
	}
	let t2;
	if ($[4] !== t1) {
		t2 = <span>{t1}</span>;
		$[4] = t1;
		$[5] = t2;
	} else {
		t2 = $[5];
	}
	return t2;
}
// A fully optional chain never throws on a short-circuit, so the prefix `obj?.a` is enough.
export function FullyOptional(t0) {
	const $ = _c(5);
	const { obj, getArg } = t0;
	let t1;
	if ($[0] !== getArg || $[1] !== obj?.a) {
		t1 = obj?.a?.b(getArg());
		$[0] = getArg;
		$[1] = obj?.a;
		$[2] = t1;
	} else {
		t1 = $[2];
	}
	let t2;
	if ($[3] !== t1) {
		t2 = <span>{t1}</span>;
		$[3] = t1;
		$[4] = t2;
	} else {
		t2 = $[4];
	}
	return t2;
}
// Conditionally evaluated chains cannot hoist a throwing read above the condition, so the
// dependency is truncated before its last optional link.
export function ConditionalContinuation(t0) {
	const $ = _c(5);
	const { obj, getArg } = t0;
	let t1;
	if ($[0] !== getArg || $[1] !== obj) {
		t1 = getArg() ? obj?.a.b(getArg()) : null;
		$[0] = getArg;
		$[1] = obj;
		$[2] = t1;
	} else {
		t1 = $[2];
	}
	let t2;
	if ($[3] !== t1) {
		t2 = <span>{t1}</span>;
		$[3] = t1;
		$[4] = t2;
	} else {
		t2 = $[4];
	}
	return t2;
}
export function ConditionalNestedContinuation(t0) {
	const $ = _c(5);
	const { obj, getArg } = t0;
	let t1;
	if ($[0] !== getArg || $[1] !== obj?.a) {
		t1 = getArg() ? obj?.a?.b.c(getArg()) : null;
		$[0] = getArg;
		$[1] = obj?.a;
		$[2] = t1;
	} else {
		t1 = $[2];
	}
	let t2;
	if ($[3] !== t1) {
		t2 = <span>{t1}</span>;
		$[3] = t1;
		$[4] = t2;
	} else {
		t2 = $[4];
	}
	return t2;
}
export function ConditionalOptionalCall(t0) {
	const $ = _c(5);
	const { obj, getArg } = t0;
	let t1;
	if ($[0] !== getArg || $[1] !== obj) {
		t1 = getArg() ? obj?.a.b?.(getArg()).c : null;
		$[0] = getArg;
		$[1] = obj;
		$[2] = t1;
	} else {
		t1 = $[2];
	}
	let t2;
	if ($[3] !== t1) {
		t2 = <span>{t1}</span>;
		$[3] = t1;
		$[4] = t2;
	} else {
		t2 = $[4];
	}
	return t2;
}
export function ConditionalComputedContinuation(t0) {
	const $ = _c(6);
	const { obj, getKey, getArg } = t0;
	let t1;
	if ($[0] !== getArg || $[1] !== getKey || $[2] !== obj) {
		t1 = getArg() ? obj?.a[getKey()]?.(getArg()) : null;
		$[0] = getArg;
		$[1] = getKey;
		$[2] = obj;
		$[3] = t1;
	} else {
		t1 = $[3];
	}
	let t2;
	if ($[4] !== t1) {
		t2 = <span>{t1}</span>;
		$[4] = t1;
		$[5] = t2;
	} else {
		t2 = $[5];
	}
	return t2;
}
export function ConditionalFullyOptional(t0) {
	const $ = _c(5);
	const { obj, getArg } = t0;
	let t1;
	if ($[0] !== getArg || $[1] !== obj?.a) {
		t1 = getArg() ? obj?.a?.b(getArg()) : null;
		$[0] = getArg;
		$[1] = obj?.a;
		$[2] = t1;
	} else {
		t1 = $[2];
	}
	let t2;
	if ($[3] !== t1) {
		t2 = <span>{t1}</span>;
		$[3] = t1;
		$[4] = t2;
	} else {
		t2 = $[4];
	}
	return t2;
}
const sproutInputs = [[{
	obj: null,
	getArg: () => {
		"use no memo";
		return 1;
	}
}], [{
	obj: { a: { b: (v) => {
		"use no memo";
		return v + 1;
	} } },
	getArg: () => {
		"use no memo";
		return 2;
	}
}]];
export const FIXTURE_ENTRYPOINT = {
	fn: (args) => {
		"use no memo";
		return StaticContinuation(...args);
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
