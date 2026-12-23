## Input

```javascript
function Component({cond}) {
  let count = 0;
  const make = (unused, callback) => async () => { await 0; callback(); };
  const args = [() => count++];
  const run = make(...args, () => null); run();
  return null;
}


const sproutInputs = [
  [{"cond":true}],
  [{"cond":false}],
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
function Component(t0) {
	let count = 0;
	const make = _temp;
	const args = [() => count++];
	const run = make(...args, _temp2);
	run();
	return null;
}
function _temp2() {
	return null;
}
function _temp(unused, callback) {
	return async () => {
		await 0;
		callback();
	};
}
const sproutInputs = [[{ "cond": true }], [{ "cond": false }]];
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
