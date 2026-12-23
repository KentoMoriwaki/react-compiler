## Input

```tsx
// @validateRefAccessDuringRender @compilationMode:"infer"

export function Button(props) {
  return <button ref={props.ref} />;
}

export const FIXTURE_ENTRYPOINT = {
  fn: Button,
  params: [{ref: null}],
  sequentialRenders: [{ref: null}, {ref: null}, {ref: {current: null}}],
};

```

## Code

```tsx
import { c as _c } from "react/compiler-runtime";
// @validateRefAccessDuringRender @compilationMode:"infer"
export function Button(props) {
	const $ = _c(2);
	let t0;
	if ($[0] !== props.ref) {
		t0 = <button ref={props.ref} />;
		$[0] = props.ref;
		$[1] = t0;
	} else {
		t0 = $[1];
	}
	return t0;
}
export const FIXTURE_ENTRYPOINT = {
	fn: Button,
	params: [{ ref: null }],
	sequentialRenders: [
		{ ref: null },
		{ ref: null },
		{ ref: { current: null } }
	]
};

```
