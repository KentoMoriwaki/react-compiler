## Input

```javascript
// @compilationMode:"infer"
function callLater(fn) {
  fn();
}

// `run` calls `push`, so passing `run` to an unknown function may push into
// `arr`. The array must be recreated whenever `props.x` changes.
function DirectCall(props) {
  const arr = [];
  const push = () => {
    arr.push(props.x);
  };
  const run = () => {
    push();
  };
  callLater(run);
  return <div>{arr}</div>;
}

// Calling `push` from a nested closure has the same effect.
function NestedCall(props) {
  const arr = [];
  const push = () => {
    arr.push(props.x);
  };
  const run = () => {
    [0].forEach(() => push());
  };
  callLater(run);
  return <div>{arr}</div>;
}

function Component(props) {
  return (
    <>
      <DirectCall x={props.x} />
      <NestedCall x={props.x} />
    </>
  );
}

export const FIXTURE_ENTRYPOINT = {
  fn: Component,
  params: [{x: 1}],
  sequentialRenders: [{x: 1}, {x: 2}, {x: 2}, {x: 3}],
};

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
// @compilationMode:"infer"
function callLater(fn) {
	fn();
}
// `run` calls `push`, so passing `run` to an unknown function may push into
// `arr`. The array must be recreated whenever `props.x` changes.
function DirectCall(props) {
	const $ = _c(2);
	let t0;
	if ($[0] !== props.x) {
		const arr = [];
		const push = () => {
			arr.push(props.x);
		};
		const run = () => {
			push();
		};
		callLater(run);
		t0 = <div>{arr}</div>;
		$[0] = props.x;
		$[1] = t0;
	} else {
		t0 = $[1];
	}
	return t0;
}
// Calling `push` from a nested closure has the same effect.
function NestedCall(props) {
	const $ = _c(2);
	let t0;
	if ($[0] !== props.x) {
		const arr = [];
		const push = () => {
			arr.push(props.x);
		};
		const run = () => {
			[0].forEach(() => push());
		};
		callLater(run);
		t0 = <div>{arr}</div>;
		$[0] = props.x;
		$[1] = t0;
	} else {
		t0 = $[1];
	}
	return t0;
}
function Component(props) {
	const $ = _c(2);
	let t0;
	if ($[0] !== props.x) {
		t0 = <><DirectCall x={props.x} /><NestedCall x={props.x} /></>;
		$[0] = props.x;
		$[1] = t0;
	} else {
		t0 = $[1];
	}
	return t0;
}
export const FIXTURE_ENTRYPOINT = {
	fn: Component,
	params: [{ x: 1 }],
	sequentialRenders: [
		{ x: 1 },
		{ x: 2 },
		{ x: 2 },
		{ x: 3 }
	]
};

```
