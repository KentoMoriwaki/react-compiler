## Input

```javascript
function Component() {
  let count = 0;
  const callbacks = [() => null]; callbacks.forEach(async cb => { await 0; cb(); }, () => count++);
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
	const callbacks = [_temp];
	callbacks.forEach(_temp2, () => count++);
	return null;
}
async function _temp2(cb) {
	await 0;
	cb();
}
function _temp() {
	return null;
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
