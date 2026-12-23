## Input

```javascript
function Component({a = 2}) {
  return a;
}

const sproutInputs = [
  [{}],
  [{a:42}],
];

export const FIXTURE_ENTRYPOINT = {
  fn: args => {
    "use no memo";
    return Component(...args);
  },
  params: [sproutInputs[0]],
  sequentialRenders: [sproutInputs[0], sproutInputs[0], sproutInputs[1], sproutInputs[1], sproutInputs[0]],
};

```

## Code

```javascript
function Component(t0) {
	const { a: t1 } = t0;
	const a = t1 === undefined ? 2 : t1;
	return a;
}
const sproutInputs = [[{}], [{ a: 42 }]];
export const FIXTURE_ENTRYPOINT = {
	fn: (args) => {
		"use no memo";
		return Component(...args);
	},
	params: [sproutInputs[0]],
	sequentialRenders: [
		sproutInputs[0],
		sproutInputs[0],
		sproutInputs[1],
		sproutInputs[1],
		sproutInputs[0]
	]
};

```
