const http = require("node:http");
const os = require("node:os");

const port = 3000;

// 创建最小 HTTP 服务，让端口映射和容器实例变得可观察。
const server = http.createServer((request, response) => {
  response.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
  response.end(
    JSON.stringify(
      {
        message: "请求已进入 Docker 容器里的 Node 服务",
        hostname: os.hostname(),
        path: request.url,
      },
      null,
      2,
    ),
  );
});

// 必须监听 0.0.0.0；只监听 127.0.0.1 会让容器外无法访问。
server.listen(port, "0.0.0.0", () => {
  console.log(`Node Demo 已监听容器内端口 ${port}`);
});
