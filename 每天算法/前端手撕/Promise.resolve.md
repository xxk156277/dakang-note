Promise.resolve 的使命：**把一个 “可能异步的结果” 最终落地成成功值**

#### 判断入参对象

    1. 是否是Promise，如果是直接返回
    2. 如果是thenable，用promise包裹后返回
    3. 如果是普通值，promise后返回

```js
Promise.myResolve = function (value) {
	// 规范1：如果参数就是当前返回的Promise，抛出循环引用错误
	if (value === this) {
		throw new TypeError("promise 存在循环引用");
	}
	// 规范2：如果是Promise实例，直接原样返回
	if (value instanceof Promise) {
		return value;
	}
	// 规范3：处理thenable对象
	if (
		(value !== null && typeof value === "object") ||
		typeof value === "function"
	) {
		const then = value.then;
		if (typeof then === "function") {
			return new Promise((resolve, reject) => {
				// 防止多次调用状态回调
				let called = false;
				try {
					then.call(
						value,
						(val) => {
							if (!called) {
								called = true;
								resolve(val);
							}
						},
						(err) => {
							if (!called) {
								called = true;
								reject(err);
							}
						}
					);
				} catch (e) {
					// then函数内部同步异常，直接reject
					if (!called) {
						called = true;
						reject(e);
					}
				}
			});
		}
	}
	// 普通原始值，直接返回成功态Promise
	return new Promise((resolve) => resolve(value));
};
```
