## Input

```tsx
type Props = { original: string };

export const DiffEditor = (({ original }: Props) => {
  return <div>{original}</div>;
});


const sproutInputs = [
  [{original:"first"}],
  [{original:"second"}],
];
export const FIXTURE_ENTRYPOINT = {
  fn: args => {
    "use no memo";
    return DiffEditor(...args);
  },
  params: [sproutInputs[0]],
  sequentialRenders: [sproutInputs[0], sproutInputs[0], ...sproutInputs.slice(1), sproutInputs.at(-1), sproutInputs[0]],
};

```

## Code

```tsx
import { c as _c } from "react/compiler-runtime";
type Props = {
	original: string;
};
export const DiffEditor = ((t0) => {
	const $ = _c(2);
	const { original } = t0;
	let t1;
	if ($[0] !== original) {
		t1 = <div>{original}</div>;
		$[0] = original;
		$[1] = t1;
	} else {
		t1 = $[1];
	}
	return t1;
});
const sproutInputs = [[{ original: "first" }], [{ original: "second" }]];
export const FIXTURE_ENTRYPOINT = {
	fn: (args) => {
		"use no memo";
		return DiffEditor(...args);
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
