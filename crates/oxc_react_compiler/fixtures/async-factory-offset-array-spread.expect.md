## Input

```javascript
function Component() {
  let count = 0;
  function make(...callbacks) { return async () => { await 0; callbacks[1](); }; }
  const args = [() => null, () => count++];
  const copied = [() => count++, ...args, () => count++];
  const run = make(...copied); run();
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
	const make = function make(...t0) {
		const callbacks = t0;
		return async () => {
			await 0;
			callbacks[1]();
		};
	};
	const args = [_temp, () => count++];
	const copied = [
		() => count++,
		...args,
		() => count++
	];
	const run = make(...copied);
	run();
	return null;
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
