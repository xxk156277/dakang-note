
```js
Object.create = function(proto){
	// 新建一个构建函数
	function F(){}
	// 构建函数的原型指向传入原型
	F.prototype = proto
	// 创建实例
	return new F()
}
```