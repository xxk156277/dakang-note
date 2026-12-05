```js
import http, { IncomingMessage, ServerResponse } from "node:http";
const PORT = 5000;

// http.createServer 创建一个底层（low level）的 HTTP 服务器
// 回调函数会在每一个进来的 HTTP 请求时执行

// req -> 请求对象

// method - get、post、put、options、delete
// get -> 读取数据
// post -> 创建数据
// put -> 替换数据
// patch -> 更新部分数据
// delete -> 删除数据

// / 、 /users
// headers - 客户端发送的实际元数据
// req body -> post/put 请求携带的数据
// res -> 响应对象

// 状态码、响应头、响应体

const server = http.createServer(
	(req: IncomingMessage, res: ServerResponse) => {
		const method = req.method;
		const url = req.url;

		// 客户端实际请求的是哪个路径
		const userAgent = req.headers["user-agent"];

		res.statusCode = 200;
		// 设置 HTTP 状态码
		// 200 -> 请求成功
		// 201、400、400、429、401

		res.setHeader("Content-Type", "text/plain");
		res.end(`Basic http node server: ${method}: ${url}: ${userAgent}`);
	}
);

server.listen(PORT, () => {
	console.log(`server is now running on port ${PORT}`);
});
```
