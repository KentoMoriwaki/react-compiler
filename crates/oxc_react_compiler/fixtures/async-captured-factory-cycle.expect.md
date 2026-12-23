## Input

```javascript
function Component() {
  let count = 0;
  function make(fn) { return wrap(fn); } function wrap(fn) { return make(fn); } wrap(async () => null);
  return null;
}

```

## Code

```javascript
function Component() {
	const make = function make(fn) {
		return wrap(fn);
	};
	function wrap(fn_0) {
		return make(fn_0);
	}
	wrap(_temp);
	return null;
}
async function _temp() {
	return null;
}

```
