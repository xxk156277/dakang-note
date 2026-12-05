# Dockerfile：把部署步骤写成代码

Dockerfile 的意义是让镜像构建过程**可重复、可审查、可版本管理**。

## 前端高频指令

| 指令 | 作用 | 前端场景 |
|---|---|---|
| `FROM` | 选择基础镜像 | Node 构建镜像、Nginx 运行镜像 |
| `WORKDIR` | 设置后续命令目录 | `/app` |
| `COPY` | 把文件复制进镜像 | 复制依赖清单、源码、`dist` |
| `RUN` | 构建镜像时执行 | `npm ci`、`npm run build` |
| `CMD` | 容器启动时的默认命令 | 启动 Node 服务 |
| `EXPOSE` | 声明应用预期监听端口 | 文档性声明 3000/80 |

## 构建时和运行时

这是最重要的区分：

```dockerfile
# 构建镜像时执行，结果写进镜像
RUN npm run build

# 启动容器时执行，代表容器里的主进程
CMD ["node", "server.js"]
```

`RUN` 可以有很多条；一个容器通常围绕一个长期运行的主进程存在。主进程结束，容器也就停止。

## 为什么常先复制 package.json

```dockerfile
FROM node:22-alpine
WORKDIR /app

# 依赖描述比业务源码变化少，先安装可提高缓存命中率
COPY package*.json ./
RUN npm ci

# 业务源码变化后，只重建后面的层
COPY . .
CMD ["npm", "start"]
```

## `.dockerignore`

它控制哪些本地文件不进入构建上下文，作用类似 `.gitignore`，但服务于 Docker 构建。

前端通常排除：

```text
node_modules
dist
.git
.env*
```

尤其不要把本机 `node_modules` 和密钥文件复制进镜像。
