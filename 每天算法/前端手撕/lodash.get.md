- 记忆点：就记两个  `replace`，把  `[`  变  `.`，把  `]`  删掉。
- 示例：`"a.b[0].c"` → `"a.b.0.c"` → `["a","b","0","c"]`

```js
function get(object, path, defaultValue) {
	// 解析路径：支持字符串 'a.b[0].c' 或数组 ['a', 'b', '0', 'c']
	const keys = Array.isArray(path)
		? path
		: String(path).replace(/\[/g, ".").replace(/\]/g, "").split(".");

	// 空路径直接返回默认值
	if (keys.length === 0) {
		return defaultValue;
	}

	let result = object;
	for (const key of keys) {
		// 中途出现 null/undefined 说明取值失败，直接返回默认值
		if (result == null) {
			return defaultValue;
		}
		result = result[key];
	}

	// 最终结果为 undefined 时也返回默认值
	return result === undefined ? defaultValue : result;
}
```
