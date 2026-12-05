```js
const instanceof_mini = (left, right) => {
	if (left == null) return false;

	const leftType = typeof left;
	if (leftType !== "object" && leftType !== "function") {
		return false;
	}

	let proto = Object.getPrototypeOf(left);
	const prototype = right.prototype;

	while (proto) {
		if (proto === prototype) {
			return true;
		}
		proto = Object.getPrototypeOf(proto);
	}

	return false;
};
```

