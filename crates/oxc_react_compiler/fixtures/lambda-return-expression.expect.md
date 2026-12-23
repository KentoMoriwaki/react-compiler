## Input

```typescript
import {invoke} from 'shared-runtime';

function useFoo() {
  const x = {};
  const result = invoke(() => x);
  console.log(result);
}

export const FIXTURE_ENTRYPOINT = {
  fn: useFoo,
  params: [],
  isComponent: false,
};

```

## Code

```typescript
import { invoke } from "shared-runtime";
function useFoo() {
	const x = {};
	const result = invoke(() => x);
	console.log(result);
}
export const FIXTURE_ENTRYPOINT = {
	fn: useFoo,
	params: [],
	isComponent: false
};

```
