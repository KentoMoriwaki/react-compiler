## Input

```javascript
function Component({cond}) {
  let count = 0;
  const make = ({callback}) => async () => { await 0; callback(); };
  const run = make({unused: () => count++, callback: () => null}); run();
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
	const run = make({
		unused: () => count++,
		callback: _temp2
	});
	run();
	return null;
}
function _temp2() {
	return null;
}
function _temp(t0) {
	const { callback } = t0;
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
