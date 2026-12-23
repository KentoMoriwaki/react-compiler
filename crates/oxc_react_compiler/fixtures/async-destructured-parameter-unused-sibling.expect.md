## Input

```javascript
function Component() {
  let count = 0;
  const run = async ({safe}) => { await 0; safe(); }; run({safe: () => null, bad: () => count++});
  return null;
}


const sproutInputs = [
  [],
  [],
];
export const FIXTURE_ENTRYPOINT = {
  fn: args => {
    "use no memo";
    return Component(...args);
  },
  params: [sproutInputs[0]],
  sequentialRenders: [sproutInputs[0], sproutInputs[0], ...sproutInputs.slice(1), sproutInputs.at(-1), sproutInputs[0]],
};

```

## Code

```javascript
function Component() {
	let count = 0;
	const run = _temp;
	run({
		safe: _temp2,
		bad: () => count++
	});
	return null;
}
function _temp2() {
	return null;
}
async function _temp(t0) {
	const { safe } = t0;
	await 0;
	safe();
}
const sproutInputs = [[], []];
export const FIXTURE_ENTRYPOINT = {
	fn: (args) => {
		"use no memo";
		return Component(...args);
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
