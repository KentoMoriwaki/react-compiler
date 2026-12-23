## Input

```javascript
// An event handler passed to JSX is not called during render, so the cache
// guard must not read `selected.id` while `selected` is null.
function Component({selected}) {
  const handleConfirm = () => {
    console.log(selected.id);
  };
  return (
    <button onClick={handleConfirm}>{selected ? selected.id : 'none'}</button>
  );
}

export const FIXTURE_ENTRYPOINT = {
  fn: Component,
  params: [{selected: null}],
  sequentialRenders: [
    {selected: null},
    {selected: {id: 'a'}},
    {selected: {id: 'a'}},
    {selected: null},
  ],
};

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
// An event handler passed to JSX is not called during render, so the cache
// guard must not read `selected.id` while `selected` is null.
function Component(t0) {
	const $ = _c(5);
	const { selected } = t0;
	let t1;
	if ($[0] !== selected) {
		t1 = () => {
			console.log(selected.id);
		};
		$[0] = selected;
		$[1] = t1;
	} else {
		t1 = $[1];
	}
	const handleConfirm = t1;
	const t2 = selected ? selected.id : "none";
	let t3;
	if ($[2] !== handleConfirm || $[3] !== t2) {
		t3 = <button onClick={handleConfirm}>{t2}</button>;
		$[2] = handleConfirm;
		$[3] = t2;
		$[4] = t3;
	} else {
		t3 = $[4];
	}
	return t3;
}
export const FIXTURE_ENTRYPOINT = {
	fn: Component,
	params: [{ selected: null }],
	sequentialRenders: [
		{ selected: null },
		{ selected: { id: "a" } },
		{ selected: { id: "a" } },
		{ selected: null }
	]
};

```
