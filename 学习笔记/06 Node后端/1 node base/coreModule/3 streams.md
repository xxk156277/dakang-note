### 使用场景：

1.  一块一块处理，不是一次性加载所有数据
2.  读取大型文件
3.  上传文件
4.  下载文件
5.  视频、音频处理
6.  压缩

### streams 类型

1. 可读流 - readable stream
   读取资源数据
2. 可写入流 - writable stream
   把数据写入的目标位置
3. 转换流 - transform stream
   读取数据、修改数据、传递数据

```js
import { Readable, Transform, Writable } from "node:stream";
import { pipeline } from "node:stream/promises";

const readableStream = Readable.from([
	"hello ",
	"from ",
	"node.js ",
	"streams",
]);

const updateStream = new Transform({
	transform(chunk, encoding, callback) {
		const text = chunk.toString();
		console.log("updateStream", text);
		callback(null, text.toUpperCase());
	},
});

const writableStream = new Writable({
	write(chunk, encoding, callback) {
		console.log("write", chunk.toString());
		callback();
	},
});

async function main(): Promise<void> {
	try {
		await pipeline(readableStream, uppercaseTransform, writableStream);
		console.log("Stream completed");
	} catch (error) {
		const msg = error instanceof Error ? error.message : "unknown error";
		console.error("stream failed", msg);
	}
}
```
