## Input

```jsx
import {useState} from 'react';

function useTagged(strings, value) {
  useState(0);
  return `${strings[0]}${value}${strings[1]}`;
}

function Component({value}) {
  const text = useTagged`value: ${value}`;
  return <div>{text}</div>;
}

export const FIXTURE_ENTRYPOINT = {
  fn: Component,
  params: [{value: 0}],
  sequentialRenders: [{value: 0}, {value: 0}],
};

```

## Code

```jsx
import { c as _c } from "react/compiler-runtime";
import { useState } from "react";
function useTagged(strings, value) {
	useState(0);
	return `${strings[0]}${value}${strings[1]}`;
}
function Component(t0) {
	const $ = _c(2);
	const { value } = t0;
	const text = useTagged`value: ${value}`;
	let t1;
	if ($[0] !== text) {
		t1 = <div>{text}</div>;
		$[0] = text;
		$[1] = t1;
	} else {
		t1 = $[1];
	}
	return t1;
}
export const FIXTURE_ENTRYPOINT = {
	fn: Component,
	params: [{ value: 0 }],
	sequentialRenders: [{ value: 0 }, { value: 0 }]
};

```
