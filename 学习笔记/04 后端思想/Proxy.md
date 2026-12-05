> 课程地址：
> https://www.youtube.com/watch?v=SqqrOspasag

proxy（网络代理）是客户端和服务端的中间层，常见的使用场景是：

1. logging：记录用户请求
2. 匿名性：
3. cache：缓存
4. block sites：内容过滤、访问控制，根据白名单/黑名单，允许/阻止特定网站或者来自特定网站的访问 
5. 反向代理：微服务 -> 负载均衡


### 反向代理为后端减轻了哪些工作？

确实是反向代理、确实做负载均衡。补上它挡掉的其他几类活，都是你天天在用的：

- 负载均衡：
	1. 请求太多一台扛不住，分摊到 N 台后端，谁有空谁干活。横向加机器就能扛更多流量
	2. 高可用：反向代理会做健康检查，发现某台不通就把它从池子里摘掉，流量只发给健康的节点；等它恢复再加回来。用户基本无感
- SSL 终结：证书只配在 Nginx 上，到后端的内网流量走明文，Node 不用管加密解密
- 静态文件：dist 里的 html/css/js/图片，Nginx 直接返回，根本到不了 Node
- 缓存：热点接口的响应缓存几秒/几分钟，后端压力骤降
- 安全隔离：后端真实 IP 不暴露公网，还能顺手做限流、黑白名单
- 路由：`/api` 转给 Node，`/` 直接返回静态，同一域名下分流

 Nginx，本质上是服务端的"大堂经理"：迎宾（接请求）、分诊（路由/负载均衡）、挡事


### 支持proxy的工具有哪些

反向代理（服务端门面）

- Nginx：最常用，反向代理+负载均衡+静态+SSL 一把梭，你项目里就在用
- Caddy：配置极简，自动申请 HTTPS 证书，想快速搭个反向代理玩首选它
- HAProxy：专业负载均衡，高并发场景的老兵
- Traefik / Envoy：云原生/K8s 圈子的，自动服务发现

正向代理（客户端代理人）

- Squid：经典款，缓存+上网审计过滤，就是第 3 题公司内网那种场景
- Clash / V2Ray：科学上网类，本质是 SOCKS5/HTTP 正向代理
- TinyProxy：轻量，搭个临时代理够用

抓包调试（中间人代理，测接口必备）

- whistle：Node 写的，前端老朋友了，配规则改请求、mock 数据一把好手
- Charles / Fiddler / mitmproxy：同类，mitmproxy 是 Python 写的、可脚本化

Node 生态（呼应你的动手题）

- http-proxy-middleware：Express/Koa 里一行中间件实现反向代理
- vite/webpack devServer 的 proxy 配置：原理就是反向代理，把 `/api` 转给后端联调

### nginx 在 web前端应用部署时的作用是什么

因为浏览器要的只是静态文件，而 Nginx 发静态文件是专业的。拆开看，你部署前端时 Nginx 干了这几件事：

1. 发 dist 产物：Nginx 用 sendfile 零拷贝发静态文件，并发高、内存占用低。让 Node 去发静态属于大材小用还慢。
2. SPA 刷新不 404：history 路由下刷新 `/user/123`，Nginx 用 `try_files $uri /index.html` 兜底回 index.html，否则直接 404。
3. 反向代理 /api：前端同源请求 `/api`，Nginx 转发给后端，跨域问题在部署层就消失了，也不用前端配一堆代理。
4. SSL 终结：证书只在 Nginx 配一次，后端走内网明文。
5. 压缩和缓存：gzip/brotli 一开，首屏体积直接砍半；静态资源加长缓存，hash 文件名变更才更新。
```nginx
location / {  
	try_files $uri $uri/ /index.html;   # SPA 兜底
}
location /api/ {  
	proxy_pass http://backend:3000/;    # 转发后端
}
```



### Q&A

1. 正向代理（Proxy）和反向代理（Reverse Proxy）是否能同时存在？

	可以， 他被称为服务网格（Service Mesh），常见于微服务架构中

2. VPN是一种Proxy么

	算是，VPN比Proxy更安全

3. 