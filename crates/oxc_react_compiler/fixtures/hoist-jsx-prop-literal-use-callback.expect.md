## Input

```javascript
import {createContext, useCallback, useContext} from 'react';
import {ValidateMemoization} from 'shared-runtime';

const ValueContext = createContext(null);

function Consumer({a}) {
  const ctx = useContext(ValueContext);
  return (
    <ValidateMemoization
      inputs={[a]}
      output={ctx}
      onlyCheckCompiled={true}
    />
  );
}

function Component({a, b}) {
  const render = useCallback(() => {
    return (
      <ValueContext value={{a}}>
        <span>{b}</span>
        <Consumer a={a} />
      </ValueContext>
    );
  }, [a, b]);

  return <div>{render()}</div>;
}

export const FIXTURE_ENTRYPOINT = {
  fn: Component,
  params: [{a: 'x', b: 1}],
  sequentialRenders: [
    {a: 'x', b: 1},
    {a: 'x', b: 2},
    {a: 'y', b: 2},
    {a: 'y', b: 3},
  ],
};

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
import { createContext, useCallback, useContext } from "react";
import { ValidateMemoization } from "shared-runtime";
const ValueContext = createContext(null);
function Consumer(t0) {
	const $ = _c(5);
	const { a } = t0;
	const ctx = useContext(ValueContext);
	let t1;
	if ($[0] !== a) {
		t1 = [a];
		$[0] = a;
		$[1] = t1;
	} else {
		t1 = $[1];
	}
	let t2;
	if ($[2] !== ctx || $[3] !== t1) {
		t2 = <ValidateMemoization inputs={t1} output={ctx} onlyCheckCompiled={true} />;
		$[2] = ctx;
		$[3] = t1;
		$[4] = t2;
	} else {
		t2 = $[4];
	}
	return t2;
}
function Component(t0) {
	const $ = _c(8);
	const { a, b } = t0;
	let t1;
	if ($[0] !== a) {
		t1 = { a };
		$[0] = a;
		$[1] = t1;
	} else {
		t1 = $[1];
	}
	let t2;
	if ($[2] !== a || $[3] !== b || $[4] !== t1) {
		t2 = () => <ValueContext value={t1}><span>{b}</span><Consumer a={a} /></ValueContext>;
		$[2] = a;
		$[3] = b;
		$[4] = t1;
		$[5] = t2;
	} else {
		t2 = $[5];
	}
	const render = t2;
	let t3;
	if ($[6] !== render) {
		t3 = <div>{render()}</div>;
		$[6] = render;
		$[7] = t3;
	} else {
		t3 = $[7];
	}
	return t3;
}
export const FIXTURE_ENTRYPOINT = {
	fn: Component,
	params: [{
		a: "x",
		b: 1
	}],
	sequentialRenders: [
		{
			a: "x",
			b: 1
		},
		{
			a: "x",
			b: 2
		},
		{
			a: "y",
			b: 2
		},
		{
			a: "y",
			b: 3
		}
	]
};

```
