任何数据结构，只要部署`iterator`接口（`Symbol.iterator`），就可以完成遍历操作。
包括 **数组、string、Set、Map 、arguments**

### iterator 的逻辑

1. 迭代器的遍历方法是首先获得一个迭代器的指针，初始时该指针指向第一条数据之前，接着通过调用 next 方法，改变指针的指向，让其指向下一条数据
2. 每一次的  `next`  都会返回一个对象，该对象有两个属性
    - `value`  代表想要获取的数据
    - `done`  布尔值，false 表示当前指针指向的数据有值，true 表示遍历已经结束

```js
let arr = [{ num: 1 }, 2, 3];
let it = arr[Symbol.iterator](); // 获取数组中的迭代器
console.log(it.next()); // { value: Object { num: 1 }, done: false }
console.log(it.next()); // { value: 2, done: false }
console.log(it.next()); // { value: 3, done: false }
console.log(it.next()); // { value: undefined, done: true }
```

部署`iterator`接口的数据结构，可以通过`for...of`进行遍历

> 所以，不同对象(Object)不能使用 `for...of ` ，但是可以使用 `for...in` 进行 key 的遍历

写一个方法，让`Object`支持`for...of`

```js
let obj = {
	name: "xxk",
	key: "1",
	age: "30",
};

obj[Symbol.iterator] = function () {
	const keyArr = Object.keys(obj);
	let index = 0;
	return {
		next: () => {
			if (index < keyArr.length) {
				const key = keyArr[index];
				const value = this[key];
				index++;
				return {
					value: { key, value },
					done: false,
				};
			} else {
				return {
					value: undefined,
					done: true,
				};
			}
		},
	};
};
```
