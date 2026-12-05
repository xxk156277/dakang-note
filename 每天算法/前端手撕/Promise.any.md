多服务容灾，优先成功的，忽略失败

- 同时请求主接口、备用接口，哪个先成功用哪个
- 多 CDN 资源加载

```js
Promise.any = function (iterable) {
	const arr = Array.from(iterable);
	return new Promise((resolve, reject) => {
		let failCount = 0;
		const errors = [];

		if (arr.length === 0) {
			return reject(new AggregateError([]));
		}

		arr.forEach((item, idx) => {
			Promise.resolve(item)
				.then((val) => resolve(val))
				.catch((err) => {
					errors[idx] = err;
					failCount++;
					if (failCount === arr.length) {
						reject(new AggregateError(errors));
					}
				});
		});
	});
};
```
