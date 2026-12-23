## Input

```jsx
export function Component({value}) {
  let result = 'initial';
  try {
    const prefix = 'p';
    result = read(prefix, value);
  } catch {
    result = 'caught';
  }
  return <div>{result}</div>;
}

```

## Code

```jsx
import { c as _c } from "react/compiler-runtime";
export function Component(t0) {
	const $ = _c(4);
	const { value } = t0;
	let result;
	try {
		let t1;
		if ($[0] !== value) {
			t1 = read("p", value);
			$[0] = value;
			$[1] = t1;
		} else {
			t1 = $[1];
		}
		result = t1;
	} catch {
		result = "caught";
	}
	let t1;
	if ($[2] !== result) {
		t1 = <div>{result}</div>;
		$[2] = result;
		$[3] = t1;
	} else {
		t1 = $[3];
	}
	return t1;
}

```
