```js
function myNew(fn, ...args) {
	// obj实例的 proto 指向 fn.prototype
	const obj = Object.create(fn.prototype);
	// this 指向obj，并执行fn
	const result = fn.apply(obj, args);

	// 如果显示返回了对象，就返回res；不然就返回obj本身
	return result !== null && typeof result === "object" ? result : obj;
}
```

#### `typeof null === 'object'`

JavaScript 最初版本的底层二进制类型标记规则：

- 引用类型：二进制前三位标记为 `000`
- `null` 在底层被存储为全零 `0x00`，刚好符合引用类型的标记，所以 `typeof` 错误判定为 `object`。
    这是最初设计的历史遗留 bug，为了兼容线上大量代码，ES 后续版本一直没有修复。
