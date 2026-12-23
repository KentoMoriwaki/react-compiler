## Input

```javascript
// The `try` body cannot throw, so the `catch` (and the `if` inside it) is pruned.
function Component(props) {
  let x = props.value;
  try {
    const unused = 1;
  } catch {
    if (props.cond) {
      x = 1;
    } else {
      x = 2;
    }
  }
  return <div>{x}</div>;
}

export const FIXTURE_ENTRYPOINT = {
  fn: Component,
  params: [{value: 0, cond: true}],
  sequentialRenders: [
    {value: 0, cond: true},
    {value: 1, cond: false},
    {value: 1, cond: true},
  ],
};

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
// The `try` body cannot throw, so the `catch` (and the `if` inside it) is pruned.
function Component(props) {
	const $ = _c(2);
	const x = props.value;
	let t0;
	if ($[0] !== x) {
		t0 = <div>{x}</div>;
		$[0] = x;
		$[1] = t0;
	} else {
		t0 = $[1];
	}
	return t0;
}
export const FIXTURE_ENTRYPOINT = {
	fn: Component,
	params: [{
		value: 0,
		cond: true
	}],
	sequentialRenders: [
		{
			value: 0,
			cond: true
		},
		{
			value: 1,
			cond: false
		},
		{
			value: 1,
			cond: true
		}
	]
};

```
