## Input

```javascript
function Component() {
  let count = 0;
  const bad = () => count++;
  const receiver = async () => {
    await 0;
    bad();
  };
  const values = [0];
  values.filter(() => true, receiver);
  values.every(() => true, receiver);
  values.some(() => true, receiver);
  values.find(() => true, receiver);
  values.findIndex(() => true, receiver);
  new Set(values).forEach(() => null, receiver);
  new Map().forEach(() => null, receiver);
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
	const bad = () => count++;
	const receiver = async () => {
		await 0;
		bad();
	};
	const values = [0];
	values.filter(_temp, receiver);
	values.every(_temp2, receiver);
	values.some(_temp3, receiver);
	values.find(_temp4, receiver);
	values.findIndex(_temp5, receiver);
	new Set(values).forEach(_temp6, receiver);
	new Map().forEach(_temp7, receiver);
	return null;
}
function _temp7() {
	return null;
}
function _temp6() {
	return null;
}
function _temp5() {
	return true;
}
function _temp4() {
	return true;
}
function _temp3() {
	return true;
}
function _temp2() {
	return true;
}
function _temp() {
	return true;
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
