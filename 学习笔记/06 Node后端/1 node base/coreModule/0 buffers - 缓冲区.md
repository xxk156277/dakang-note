
### 为什么有buffers

1. 处理原始二进制数据（raw binary data）
2. 二进制数据 - 当你的数据以字节（bytes）形式存储
3. 字符串的方式处理字节非常困难

### buffers使用的场景

1. read files - 读取文件
2. receiving http req bodies - 接受http的body
3. working with stream - 流式传输
4. handling images、pdf files、videos - 处理图片、PDF文件、视频
5. encrypt and hashing - 加密处理
 
### Buffer.from

将string转化成buffer

```js
const textBuffer = Buffer.from("Node");
console.log(textBuffer);         // <Buffer 4e 6f 64 65>
console.log(textBuffer.length);  // 4

```

### .toString

将buffer转化成string

```js
console.log(textBuffer.toString("utf-8")); //Node
```

### Buffer.alloc

创建指定个数的buffer，并填充 00
  
```js
const newBuffer = Buffer.alloc(5)
console.log(newBuffer)   // <Buffer 00 00 00 00 00>
```

### .write

```js
newBuffer.write('API') // <Buffer 41 50 49 00 00>
```


### Buffer.concat

```js
const chunks = [
	Buffer.from('Hello '),
	Buffer.from('Node '),
	Buffer.from('JS')
]

const combinaBuffer = Buffer.concat(chunks)

console.log(combineBuffer, combineBuffer.toString("utf-8"));
// <Buffer 48 65 6c 6c 6f 20 4e 6f 64 65 20 4a 53> Hello Node JS

```