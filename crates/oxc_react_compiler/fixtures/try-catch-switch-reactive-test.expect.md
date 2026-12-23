## Input

```javascript
// Constant assignments in the cases of a `switch` inside `try` make the
// variable reactive through the `switch`'s test.
function Component({kind}) {
  let value;
  try {
    switch (kind) {
      case 1:
        value = 'one';
        break;
      default:
        value = 'other';
    }
  } catch {
    value = 'caught';
  }
  return <div>{value}</div>;
}

export const FIXTURE_ENTRYPOINT = {
  fn: Component,
  params: [{kind: 1}],
  sequentialRenders: [{kind: 1}, {kind: 2}, {kind: 1}],
};

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
// Constant assignments in the cases of a `switch` inside `try` make the
// variable reactive through the `switch`'s test.
function Component(t0) {
	const $ = _c(2);
	const { kind } = t0;
	let value;
	try {
		bb0: switch (kind) {
			case 1: {
				value = "one";
				break bb0;
			}
			default: {
				value = "other";
			}
		}
	} catch {
		value = "caught";
	}
	let t1;
	if ($[0] !== value) {
		t1 = <div>{value}</div>;
		$[0] = value;
		$[1] = t1;
	} else {
		t1 = $[1];
	}
	return t1;
}
export const FIXTURE_ENTRYPOINT = {
	fn: Component,
	params: [{ kind: 1 }],
	sequentialRenders: [
		{ kind: 1 },
		{ kind: 2 },
		{ kind: 1 }
	]
};

```
