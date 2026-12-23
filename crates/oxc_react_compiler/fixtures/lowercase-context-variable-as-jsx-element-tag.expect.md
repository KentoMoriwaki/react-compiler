## Input

```javascript
const navTitle = getTitle();

function NavTitle() {
  const Title = navTitle;
  return <Title value={1} />;
}

export const FIXTURE_ENTRYPOINT = {
  fn: NavTitle,
  params: [],
};

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
const navTitle = getTitle();
function NavTitle() {
	const $ = _c(1);
	let t0;
	if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
		t0 = <navTitle value={1} />;
		$[0] = t0;
	} else {
		t0 = $[0];
	}
	return t0;
}
export const FIXTURE_ENTRYPOINT = {
	fn: NavTitle,
	params: []
};

```
