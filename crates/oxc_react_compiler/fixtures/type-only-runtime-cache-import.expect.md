## Input

```tsx
import type { c as useMemoCache } from 'react/compiler-runtime';

function Component(props: { text: string }) {
  return <div>{props.text}</div>;
}

export const FIXTURE_ENTRYPOINT = {
  fn: Component,
  params: [{ text: 'hello' }],
};

```

## Code

```tsx
import { c as _c } from "react/compiler-runtime";
import type { c as useMemoCache } from "react/compiler-runtime";
function Component(props) {
	const $ = _c(2);
	let t0;
	if ($[0] !== props.text) {
		t0 = <div>{props.text}</div>;
		$[0] = props.text;
		$[1] = t0;
	} else {
		t0 = $[1];
	}
	return t0;
}
export const FIXTURE_ENTRYPOINT = {
	fn: Component,
	params: [{ text: "hello" }]
};

```
