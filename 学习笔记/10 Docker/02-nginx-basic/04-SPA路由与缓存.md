# SPA 路由与缓存

## 为什么刷新前端路由会 404

前端路由跳转 `/products/1` 时，JavaScript 在浏览器内切换页面，并没有请求同名 HTML 文件。

但用户直接刷新后，浏览器会真的请求 `/products/1`。Nginx 若按静态文件查找，就会发现磁盘上没有这个文件并返回 404。

## SPA 回退

```nginx
location / {
    # 文件存在就返回文件；否则统一返回 index.html，让前端路由接管
    try_files $uri $uri/ /index.html;
}
```

注意：`/api` 应有更具体的 `location`，不能也回退到 `index.html`，否则接口错误可能伪装成 HTML `200`。

## 前端缓存的核心矛盾

- 希望 JS/CSS 缓存很久，提高加载速度。
- 又希望发版后用户立即拿到新版本。

Vite 会给资源文件加入内容 hash，例如 `app.8f3a1.js`。内容变化，文件名也变化，因此可以长期缓存。

```nginx
# 带内容 hash 的构建资源可以长期缓存
location /assets/ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}

# index.html 负责引用最新资源文件，不应长期强缓存
location = /index.html {
    add_header Cache-Control "no-cache";
}
```

## 记忆模型

```text
index.html：入口指针，要经常确认是否更新
hash 资源：内容地址，不变就大胆复用
```
