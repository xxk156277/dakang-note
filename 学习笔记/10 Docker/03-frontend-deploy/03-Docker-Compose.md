# Docker Compose：保存一组启动参数

长命令容易忘记端口、挂载和环境变量。Compose 用 YAML 保存这些运行关系。

```yaml
services:
  web:
    # 使用当前目录 Dockerfile 构建镜像
    build: .
    ports:
      # 宿主机 18081 转发到容器 80
      - "18081:80"
```

## 常用生命周期

```bash
# 根据 Dockerfile 构建，并在后台启动服务
docker compose up -d --build

# 查看服务状态
docker compose ps

# 跟随 web 服务日志
docker compose logs -f web

# 停止并删除容器和默认网络
docker compose down
```

## Compose 与 Dockerfile 分工

| 文件 | 回答的问题 |
|---|---|
| Dockerfile | 镜像里面有什么，怎样构建 |
| compose.yaml | 启动哪些容器，它们的端口、网络、挂载是什么 |

Compose 不是必须的。只有一个简单容器时，`docker run` 也能完成；它的价值是让启动参数可读、可重复。

## 服务名也是网络名

多个 Compose 服务默认进入同一网络，可以用服务名访问：

```text
web 容器 → http://api:3000
```

这里的 `api` 不是公网域名，而是 Compose 内部 DNS 解析的服务名。
