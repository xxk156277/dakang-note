# 选择体积较小的 Node 运行环境，并固定主版本。
FROM node:22-alpine

# 后续复制和命令都在 /app 中执行。
WORKDIR /app

# 本 Demo 无第三方依赖，只复制运行所需文件。
COPY package.json server.js ./

# 说明服务预期监听 3000；真正映射仍由 docker run -p 决定。
EXPOSE 3000

# 容器启动时运行 Node 服务。
CMD ["npm", "start"]
