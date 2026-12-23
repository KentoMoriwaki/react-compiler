## Input

```javascript
// @validateExhaustiveMemoizationDependencies:false
import {useMemo} from 'react';
function Component(props) {
  const x = useMemo(() => {
    if (props.cond) {
      if (props.cond) {
        return props.value;
      }
    }
  }, [props.cond]);
  return x;
}

const sproutInputs = [
  [{"cond":false,"value":2}],
  [{"cond":true,"value":12}],
];

export const FIXTURE_ENTRYPOINT = {
  fn: args => {
    "use no memo";
    return Component(...args);
  },
  params: [sproutInputs[0]],
  sequentialRenders: [sproutInputs[0], sproutInputs[0], sproutInputs[1], sproutInputs[1], sproutInputs[0]],
};

```

## Code

```javascript
// @validateExhaustiveMemoizationDependencies:false
import { useMemo } from "react";
function Component(props) {
	let t0;
	bb0: {
		if (props.cond) {
			if (props.cond) {
				t0 = props.value;
				break bb0;
			}
		}
		t0 = undefined;
	}
	const x = t0;
	return x;
}
const sproutInputs = [[{
	"cond": false,
	"value": 2
}], [{
	"cond": true,
	"value": 12
}]];
export const FIXTURE_ENTRYPOINT = {
	fn: (args) => {
		"use no memo";
		return Component(...args);
	},
	params: [sproutInputs[0]],
	sequentialRenders: [
		sproutInputs[0],
		sproutInputs[0],
		sproutInputs[1],
		sproutInputs[1],
		sproutInputs[0]
	]
};

```
