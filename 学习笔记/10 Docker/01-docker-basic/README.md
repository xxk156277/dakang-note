# 01｜Docker 基础

> 目标：不背容器术语，先建立“打包一次，到处以同样方式运行”的心智模型。

## 本章内容

| 序号 | 内容 | 掌握标准 |
|---|---|---|
| 1 | [[01-为什么需要Docker|为什么需要 Docker]] | 能说出它解决的环境差异问题 |
| 2 | [[02-镜像与容器|镜像与容器]] | 能区分模板和运行实例 |
| 3 | [[03-Dockerfile|Dockerfile]] | 能读懂前端常见指令 |
| 4 | [[04-端口与挂载|端口与挂载]] | 能解释 `-p` 与 `-v` |
| 5 | [[05-常用命令|常用命令]] | 能完成构建、启动、看日志、停止 |
| 6 | [[06-自测题|自测题]] | 闭卷回答核心问题 |

可运行 Demo：[[学习笔记/10 Docker/01-docker-basic/demos/node-server/README|node-server]]。

## 完成标志

- [ ] 能画出 `Dockerfile → Image → Container`。
- [ ] 能解释为什么删掉容器后镜像还在。
- [ ] 能用 `docker build` 和 `docker run` 启动 Demo。
- [ ] 能用 `docker logs`、`docker ps`、`docker stop` 管理 Demo。
- [ ] 能解释容器内的 `3000` 为什么不能直接等同宿主机的 `3000`。
