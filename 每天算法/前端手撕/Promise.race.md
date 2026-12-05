竞速，取第一个完成的（成功 / 失败都算）
- 请求超时拦截
- 多渠道资源，谁先加载完展示谁
- 入参是 `Set`、`Map`、字符串、`arguments`、生成器对象 `function*` 返回值

```js
Promise.race = function(iterable){
	const arr = Array.from(iterable)
	return new Promise((resolve,reject)=>{
		arr.forEach(item=>{
			Promise.resolve(item).then(resolve,reject)
		})
	})
}
```