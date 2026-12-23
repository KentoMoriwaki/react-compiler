## Input

```tsx
export const Example: FC<any> = (props) => {
  const {
    ['data-testid']: testId,
  } = props;
  return <div data-testid={testId}>Hello</div>;
};


const sproutInputs = [
  [{"data-testid":"first"}],
  [{"data-testid":"second"}],
];
export const FIXTURE_ENTRYPOINT = {
  fn: args => {
    "use no memo";
    return Example(...args);
  },
  params: [sproutInputs[0]],
  sequentialRenders: [sproutInputs[0], sproutInputs[0], ...sproutInputs.slice(1), sproutInputs.at(-1), sproutInputs[0]],
};

```

## Code

```tsx
import { c as _c } from "react/compiler-runtime";
export const Example: FC<any> = (props) => {
	const $ = _c(2);
	const { "data-testid": testId } = props;
	let t0;
	if ($[0] !== testId) {
		t0 = <div data-testid={testId}>Hello</div>;
		$[0] = testId;
		$[1] = t0;
	} else {
		t0 = $[1];
	}
	return t0;
};
const sproutInputs = [[{ "data-testid": "first" }], [{ "data-testid": "second" }]];
export const FIXTURE_ENTRYPOINT = {
	fn: (args) => {
		"use no memo";
		return Example(...args);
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
