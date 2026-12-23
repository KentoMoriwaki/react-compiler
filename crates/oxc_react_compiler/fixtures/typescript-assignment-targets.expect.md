## Input

```typescript
function Component(props: {value: number}) {
  let local = 0;
  let updated = 0;
  const obj = {x: props.value};
  const read = () => local;

  (local as unknown as number) = obj.x;
  ((local) as number) = obj.x;
  (local satisfies number) = local + 1;
  (local!) = local + 1;

  (obj.x as number) = local;
  (((obj.x)) as number) = local;
  (obj.x satisfies number) = local;
  (obj.x!) = local;

  (getObject()[getKey()] as number) = getValue();

  (local as number) += 1;
  (local satisfies number) -= 1;
  (local!) *= 2;

  (obj.x as number) += local;
  (obj.x satisfies number) -= local;
  (obj.x!) *= local;

  (updated as number)++;
  ++(obj.x!);

  return read() + obj.x + updated;
}

export const FIXTURE_ENTRYPOINT = {
  fn: Component,
  params: [{value: 0}],
};

```

## Code

```typescript
import { c as _c } from "react/compiler-runtime";
function Component(props) {
	const $ = _c(3);
	let obj;
	let t0;
	if ($[0] !== props.value) {
		let local = 0;
		obj = { x: props.value };
		const read = () => local;
		local = obj.x;
		local = obj.x;
		local = local + 1;
		local = local + 1;
		obj.x = local;
		obj.x = local;
		obj.x = local;
		obj.x = local;
		getObject()[getKey()] = getValue();
		local = local + 1;
		local = local - 1;
		local = local * 2;
		obj.x = obj.x + local;
		obj.x = obj.x - local;
		obj.x = obj.x * local;
		let t1 = obj.x;
		++t1;
		obj.x = t1;
		t0 = read();
		$[0] = props.value;
		$[1] = obj;
		$[2] = t0;
	} else {
		obj = $[1];
		t0 = $[2];
	}
	return t0 + obj.x + 1;
}
export const FIXTURE_ENTRYPOINT = {
	fn: Component,
	params: [{ value: 0 }]
};

```
