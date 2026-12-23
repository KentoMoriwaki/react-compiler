## Input

```javascript
// @compilationMode:annotation
const shared = {
  value: 0,
  toString() {
    return this.value;
  },
};
function tag() {
  return shared;
}

function Component({tag}) {
  'use memo';
  const result = tag`value`;
  result.value++;
  return result + '';
}

export const FIXTURE_ENTRYPOINT = {
  fn: Component,
  params: [{tag}],
  sequentialRenders: [{tag}, {tag}],
};

```

## Code

```javascript
// @compilationMode:annotation
const shared = {
	value: 0,
	toString() {
		return this.value;
	}
};
function tag() {
	return shared;
}
function Component(t0) {
	"use memo";
	const { tag } = t0;
	const result = tag`value`;
	let t1 = result.value;
	t1++;
	result.value = t1;
	return result + "";
}
export const FIXTURE_ENTRYPOINT = {
	fn: Component,
	params: [{ tag }],
	sequentialRenders: [{ tag }, { tag }]
};

```
