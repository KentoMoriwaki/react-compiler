## Input

```javascript
function Component({ stop }) {
  let count = 0;
  const cb = () => count++;
  const start = () => { if (stop) start(); }; start();
  return null;
}

```

## Code

```javascript
function Component(t0) {
	const { stop } = t0;
	let count = 0;
	const start = () => {
		if (stop) {
			start();
		}
	};
	start();
	return null;
}

```
