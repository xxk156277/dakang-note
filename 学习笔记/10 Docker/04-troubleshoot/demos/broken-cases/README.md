# Broken Cases｜三个可复现故障

这些配置语法都是正确的，但行为故意有问题。目标是练习判断故障发生在哪一层。

## 启动

```bash
# 启动三个故障服务
docker compose up -d

# 确认三个容器都在运行，并观察只有两个服务发布了宿主机端口
docker compose ps
```

## 实验一：SPA 刷新 404

```bash
# 首页真实存在，因此返回 200
curl -o /dev/null -s -w '%{http_code}\n' http://127.0.0.1:18082/

# 磁盘中没有 about 文件，且配置没有回退，因此返回 404
curl -o /dev/null -s -w '%{http_code}\n' http://127.0.0.1:18082/about
```

修复：把 `nginx-spa-broken.conf` 改为：

```nginx
# 文件不存在时返回首页，让前端路由接管。
try_files $uri $uri/ /index.html;
```

## 实验二：代理上游不可达 502

```bash
# Nginx 能收到请求，但容器内 3999 没有后端服务，因此返回 502
curl -o /dev/null -s -w '%{http_code}\n' http://127.0.0.1:18083/api/users

# 错误日志会出现连接上游失败信息
docker compose logs proxy-broken
```

修复方向：启动真实 API，并把 `proxy_pass` 改成正确的 Compose 服务名和容器端口。

## 实验三：容器正常但宿主机没有入口

`hidden-port` 没有 `ports`：

```bash
# 容器状态仍然是 Up
docker compose ps hidden-port

# 在容器内部访问 Nginx 成功
docker compose exec hidden-port wget -qO- http://127.0.0.1/
```

但宿主机没有对应访问端口。修复是给服务添加例如 `18084:80`，而不是修改 Nginx 的 `listen 80`。

## 清理

```bash
# 停止并删除实验容器和默认网络
docker compose down
```

## 三个故障分别在哪一层

| 故障 | 已经正常的部分 | 出错层 |
|---|---|---|
| `/about` 404 | 端口、容器、Nginx 都通 | Nginx 路径回退 |
| `/api/users` 502 | 浏览器到 Nginx 已通 | Nginx 到上游 |
| `hidden-port` 外部不可达 | 容器和 Nginx 正常 | Docker 宿主机端口映射 |
