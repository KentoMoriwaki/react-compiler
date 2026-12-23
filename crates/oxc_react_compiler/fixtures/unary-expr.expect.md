## Input

```javascript
// @enablePreserveExistingMemoizationGuarantees:false
function component(a) {
  let t = {t: a};
  let z = +t.t;
  let q = -t.t;
  let p = void t.t;
  let n = delete t.t;
  let m = !t.t;
  let e = ~t.t;
  let f = typeof t.t;
  return {z, p, q, n, m, e, f};
}

const sproutInputs = [
  [1],
  [11],
];

export const FIXTURE_ENTRYPOINT = {
  fn: args => {
    "use no memo";
    return component(...args);
  },
  params: [sproutInputs[0]],
  sequentialRenders: [sproutInputs[0], sproutInputs[0], sproutInputs[1], sproutInputs[1], sproutInputs[0]],
};

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
// @enablePreserveExistingMemoizationGuarantees:false
function component(a) {
	const $ = _c(8);
	const t = { t: a };
	const z = +t.t;
	const q = -t.t;
	const p = void t.t;
	const n = delete t.t;
	const m = !t.t;
	const e = ~t.t;
	const f = typeof t.t;
	let t0;
	if ($[0] !== e || $[1] !== f || $[2] !== m || $[3] !== n || $[4] !== p || $[5] !== q || $[6] !== z) {
		t0 = {
			z,
			p,
			q,
			n,
			m,
			e,
			f
		};
		$[0] = e;
		$[1] = f;
		$[2] = m;
		$[3] = n;
		$[4] = p;
		$[5] = q;
		$[6] = z;
		$[7] = t0;
	} else {
		t0 = $[7];
	}
	return t0;
}
const sproutInputs = [[1], [11]];
export const FIXTURE_ENTRYPOINT = {
	fn: (args) => {
		"use no memo";
		return component(...args);
	},
	params: [sproutInputs[0]],
	sequentialRenders: [
		sproutInputs[0],
		sproutInputs[0],
		sproutInputs[1],
		sproutInputs[1],
		sproutInputs[0]
	]
};

```
