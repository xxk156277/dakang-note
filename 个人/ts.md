## 高级类型

| 类型                | 用法                      |
| ----------------- | ----------------------- |
| Union 联合类型        | 多选一（比如 string 或 number） |
| Intersection 交叉类型 | 合并多个类型为一个               |
| Generic 泛型        | 参数化类型，让函数更通用            |
| Type Alias 类型别名   | 给复杂类型取名字                |
| Interface 扩展      | 继承多个接口                  |

### Union 联合类型

```js
const x: string | number = 123;
```

### Intersection 交叉类型

```js
type A = { name: string };
type B = { age: string };
type C = A & B;
```

### 类型别名 - Type Alias

```js
type x = "A" | "B" | "baba";
```

### 类型断言

```js
const x:any='123'

const s:number = (x as string).length
```

### 泛型 T

类型占位符

```js
function test<T>(data: T): T {
	return data;
}

test < string > "123";
test < number > 123;
```

### 约束泛型

限制泛型必须包括某个属性

```js
interface Person {
	name:string
}

function test<T extends Person>(data:T){
	return data
}

test({name:'123',age:'18'})
test({id:'123',age:'18'})
```

### 条件类型

```ts
type test<T> = T extends '奶茶'? string:number

let a:test<"奶茶">
let b:test<123>
```

## Interface

定义对象的属性数据格式

```ts
interface User {
	name:string,
	age?:number,// 可以没有age
	readonly changeOneTime:boolean // 只能赋值一次
}

```

接口可以继承

```ts
interface TeacherUser extends User{
	tid:number
}
```

接口约束函数

```ts
interface SayHi {
	(name:string):string
}

const test:SayHi = (name:string)=>{
	return name+',hello'
}
```

接口定义类

```js
interface ISpeak {
  speak(): void;
}

interface IRun {
  run(): void;
}

// 类可以 implements 多个接口
class Cat implements ISpeak, IRun {
  constructor(public name: string) {}
  speak() {
    console.log('miao');
  }
  run() {
    console.log(`${this.name} is running`);
  }
}
```

## TS 中的类

| 修饰符    | 含义                             |
| --------- | -------------------------------- |
| public    | 公共的，谁都能访问               |
| private   | 私有的，只有类内部能用           |
| protected | 受保护的，子类能访问但外部不能   |
| static    | 属于类本身，比如 Array.isArray() |
| readonly  | contructor 中赋值后就不能再修改  |

### 抽象类

抽象类是“不能直接被实例化”的类。 它是给子类“定标准”，由子类去实现。

```js
abstract class A {
	abstract make():void
}
```

使用场景：

- 统一不同业务模块的结构；
- 定义基础逻辑框架，让各子类去定制。

## enum 枚举

一组命名的常量组合

```ts
// 数字枚举
enum testA = {x,y}
testA[0]

// 字符串枚举
enum testB = {name:'xiaoli',age:18}
testB.name
```

## TS 函数

### 函数重载

定义多个同名函数，通过入参的类型，来执行不同逻辑

```ts
function tea(info: string): string;
function tea(info: number): string;
function tea(info: any): string {
	if (typeof info === "string") {
		return "奶茶口味：" + info;
	} else {
		return "奶茶编号：" + info;
	}
}

console.log(tea("抹茶")); // 奶茶口味：抹茶
console.log(tea(101)); // 奶茶编号：101
```

## TS 装饰器

| 装饰器类型 | 作用对象          | 举例                      |
| ---------- | ----------------- | ------------------------- |
| 类装饰器   | 整个类            | `@Controller`、`@Service` |
| 方法装饰器 | 类中的方法        | `@Get`、`@Post`           |
| 属性装饰器 | 类的属性          | `@Autowired`              |
| 参数装饰器 | 构造函数/方法参数 | `@Inject`                 |

### 类装饰器

```js
function Animal(target: Function) { 
	target.prototype.type = "哺乳类";
} 

@Animal 
class Dog {} 

const d = new Dog(); 
console.log((d as any).type); // 哺乳类

```
