## Input

```javascript
// @eslintSuppressionRules:["my-app","react-rule"] @validateExhaustiveMemoizationDependencies:false

/* eslint-disable my-app/react-rule */
function lowercasecomponent() {
  'use forget';
  const x = [];
  // eslint-disable-next-line my-app/react-rule
  return <div>{x}</div>;
}
/* eslint-enable my-app/react-rule */

export const FIXTURE_ENTRYPOINT = {
  fn: lowercasecomponent,
  params: [],
};

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
// @eslintSuppressionRules:["my-app","react-rule"] @validateExhaustiveMemoizationDependencies:false
/* eslint-disable my-app/react-rule */
function lowercasecomponent() {
	"use forget";
	const $ = _c(1);
	let t0;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		const x = [];
		t0 = <div>{x}</div>;
		$[0] = t0;
	} else {
		t0 = $[0];
	}
	return t0;
}
/* eslint-enable my-app/react-rule */
export const FIXTURE_ENTRYPOINT = {
	fn: lowercasecomponent,
	params: []
};

```
