## Input

```tsx
function Component() {
  declare const document: Document | undefined;
  const env = typeof document === "undefined" ? "server" : document.nodeName;
  return <div>{env}</div>;
}

export const FIXTURE_ENTRYPOINT = {
  fn: Component,
  params: [{}],
};

```

## Code

```tsx
import { c as _c } from "react/compiler-runtime";
function Component() {
	const $ = _c(1);
	const env = typeof document === "undefined" ? "server" : document.nodeName;
	let t0;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		t0 = <div>{env}</div>;
		$[0] = t0;
	} else {
		t0 = $[0];
	}
	return t0;
}
export const FIXTURE_ENTRYPOINT = {
	fn: Component,
	params: [{}]
};

```
