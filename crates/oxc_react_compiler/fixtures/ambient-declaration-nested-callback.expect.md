## Input

```tsx
function Component() {
  declare const document: Document | undefined;
  const readEnv = () => (typeof document === "undefined" ? "server" : document.nodeName);
  return <button onClick={readEnv}>{readEnv()}</button>;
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
	const readEnv = _temp;
	let t0;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		t0 = <button onClick={readEnv}>{readEnv()}</button>;
		$[0] = t0;
	} else {
		t0 = $[0];
	}
	return t0;
}
function _temp() {
	return typeof document === "undefined" ? "server" : document.nodeName;
}
export const FIXTURE_ENTRYPOINT = {
	fn: Component,
	params: [{}]
};

```
