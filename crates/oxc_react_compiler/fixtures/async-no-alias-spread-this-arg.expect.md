## Input

```javascript
function Component({cond}) {
  let count = 0;
  const bad = () => count++;
  const callbacks = [() => true, async () => { await 0; bad(); }];
  [0].filter(...callbacks);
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
	const bad = () => count++;
	const callbacks = [_temp, async () => {
		await 0;
		bad();
	}];
	[0].filter(...callbacks);
	return null;
}
function _temp() {
	return true;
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
