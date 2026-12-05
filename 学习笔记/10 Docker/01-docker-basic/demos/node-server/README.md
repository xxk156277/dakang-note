# Node Server｜第一个 Docker Demo

这个 Demo 不用 Express，只使用 Node 内置模块，目的是让镜像、容器、端口和日志变得可观察。

## 请求链路

```text
浏览器 / curl :13000
  → 宿主机 13000
  → Docker 端口映射
  → 容器内 Node :3000
  → 返回 hostname 和请求路径
```

## 先预测

1. 只执行 `docker build` 后，访问 3000 会成功吗？
2. 去掉 `-p 13000:3000` 后，宿主机还能访问吗？
3. 连续启动两个容器，返回的 `hostname` 是否相同？

## 一次跑通

在本目录执行：

```bash
# 构建镜像
docker build -t frontend-docker-demo:local .

# 后台启动容器，并映射宿主机与容器的 3000 端口
docker run --rm -d --name frontend-docker-demo -p 13000:3000 frontend-docker-demo:local

# 发起请求，观察返回的容器 hostname
curl http://127.0.0.1:13000/hello

# 查看服务启动日志
docker logs frontend-docker-demo

# 停止容器；因为使用了 --rm，停止后会自动删除
docker stop frontend-docker-demo
```

## 你会看到

```json
{
  "message": "请求已进入 Docker 容器里的 Node 服务",
  "hostname": "容器生成的主机名",
  "path": "/hello"
}
```

## 故意失败一次

```bash
# 不做端口映射，容器内服务仍运行，但宿主机访问不到
docker run --rm -d --name frontend-no-port frontend-docker-demo:local

# 预期连接失败
curl http://127.0.0.1:13000

# 检查容器本身其实正常，再清理它
docker logs frontend-no-port
docker stop frontend-no-port
```

结论：程序监听端口、镜像声明端口、宿主机映射端口是三个不同层次。
