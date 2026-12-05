# 第一阶段：Node 和 Vite 只负责把源码构建成 dist。
FROM node:22-alpine AS builder

WORKDIR /app

# 先复制依赖清单，使源码变化时仍可复用依赖安装层。
COPY package.json ./
RUN npm install --no-audit --no-fund

# 复制源码并执行生产构建。
COPY index.html ./
COPY src ./src
RUN npm run build

# 第二阶段：最终镜像只需要 Nginx、配置和 dist。
FROM nginx:1.29-alpine

# 替换默认站点配置，并复制上一阶段的构建产物。
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

# 说明 Nginx 在容器内监听 80；宿主机映射由 Compose 决定。
EXPOSE 80
