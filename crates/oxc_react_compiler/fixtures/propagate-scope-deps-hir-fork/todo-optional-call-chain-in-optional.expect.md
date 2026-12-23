## Input

```typescript
// @enablePropagateDepsInHIR
function useFoo(props: {value: {x: string; y: string} | null}) {
  const value = props.value;
  return createArray(value?.x, value?.y)?.join(', ');
}

function createArray<T>(...args: Array<T>): Array<T> {
  return args;
}




const sproutInputs = [
  [{value:null}],
  [{value:{x:"a",y:"b"}}],
];
export const FIXTURE_ENTRYPOINT = {
  fn: args => {
    "use no memo";
    return useFoo(args[0]);
  },
  params: [sproutInputs[0]],
  sequentialRenders: [sproutInputs[0], sproutInputs[0], ...sproutInputs.slice(1), sproutInputs.at(-1), sproutInputs[0]],
};

```

## Code

```typescript
import { c as _c } from "react/compiler-runtime";
// @enablePropagateDepsInHIR
function useFoo(props) {
	const $ = _c(3);
	const value = props.value;
	let t0;
	if ($[0] !== value?.x || $[1] !== value?.y) {
		t0 = createArray(value?.x, value?.y)?.join(", ");
		$[0] = value?.x;
		$[1] = value?.y;
		$[2] = t0;
	} else {
		t0 = $[2];
	}
	return t0;
}
function createArray<T,>(...t0: Array<T>): Array<T> {
	const args = t0;
	return args;
}
const sproutInputs = [[{ value: null }], [{ value: {
	x: "a",
	y: "b"
} }]];
export const FIXTURE_ENTRYPOINT = {
	fn: (args) => {
		"use no memo";
		return useFoo(args[0]);
	},
	params: [sproutInputs[0]],
	sequentialRenders: [
		sproutInputs[0],
		sproutInputs[0],
		...sproutInputs.slice(1),
		sproutInputs.at(-1),
		sproutInputs[0]
	]
};

```
