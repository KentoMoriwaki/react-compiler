## Input

```javascript
// @validateNoFreezingKnownMutableFunctions
import { useEffect, useState } from 'react';

export function useTicker(isPlaying) {
  const [total, setTotal] = useState(0);
  useEffect(() => {
    if (!isPlaying) return;
    let last = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      setTotal(t => t + (now - last));
      last = now;
    }, 1000);
    return () => clearInterval(id);
  }, [isPlaying]);
  return total;
}

```

## Code

```javascript
import { c as _c } from "react/compiler-runtime";
// @validateNoFreezingKnownMutableFunctions
import { useEffect, useState } from "react";
export function useTicker(isPlaying) {
	const $ = _c(3);
	const [total, setTotal] = useState(0);
	let t0;
	let t1;
	if ($[0] !== isPlaying) {
		t0 = () => {
			if (!isPlaying) {
				return;
			}
			let last = Date.now();
			const id = setInterval(() => {
				const now = Date.now();
				setTotal((t) => t + (now - last));
				last = now;
			}, 1e3);
			return () => clearInterval(id);
		};
		t1 = [isPlaying];
		$[0] = isPlaying;
		$[1] = t0;
		$[2] = t1;
	} else {
		t0 = $[1];
		t1 = $[2];
	}
	useEffect(t0, t1);
	return total;
}

```
