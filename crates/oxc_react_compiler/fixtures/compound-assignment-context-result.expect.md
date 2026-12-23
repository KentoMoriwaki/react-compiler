## Input

```javascript
function Component({values}) {
  let count = 0;
  values.forEach(value => {
    count += value;
    const result = count += value;
    console.log(result);
  });
  return count;
}

export const FIXTURE_ENTRYPOINT = {
  fn: Component,
  params: [{values: [1, 2]}],
};

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
function Component(t0) {
	const $ = _c(2);
	const { values } = t0;
	let count;
	if ($[0] !== values) {
		count = 0;
		values.forEach((value) => {
			count = count + value;
			count = count + value;
			const result = count;
			console.log(result);
		});
		$[0] = values;
		$[1] = count;
	} else {
		count = $[1];
	}
	return count;
}
export const FIXTURE_ENTRYPOINT = {
	fn: Component,
	params: [{ values: [1, 2] }]
};

```
