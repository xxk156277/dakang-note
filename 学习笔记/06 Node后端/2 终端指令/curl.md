curl是一个命令行工具，用来想某个URL发送HTTP请求，相当于在终端模拟浏览器或者脚本客户端
常用来开发时测试某个接口，看返回头和状态码

## 最常用

| 参数 | 长参数 | 作用 | 典型场景 |
|------|--------|------|----------|
| **`-X METHOD`** | `--request` | 指定 HTTP 方法 | `-X POST`、`-X OPTIONS`、`-X DELETE`（默认是 **GET**） |
| **`-H '名: 值'`** | `--header` | 加请求头 | `Content-Type: application/json`、`Authorization: Bearer ...` |
| **`-i`** | `--include` | 响应里**带上响应头** | 看状态码、CORS 头、Content-Type |
| **`-v`** | `--verbose` | **更详细的调试信息** | 看完整请求/响应、TLS 握手、重定向过程 |
| **`-L`** | `--location` | 跟**重定向**（3xx） | 请求会跳转到新 URL 时继续跟过去 |
| **`-o 文件`** | `--output` | 把**响应体**存成文件 | 下载文件 |
| **`-O`** | `--remote-name` | 用**远程文件名**保存 | 下载时保留服务器上的文件名 |

---

## 发带「正文」的请求（API 常用）

| 参数 | 长参数 | 作用 | 典型场景 |
|------|--------|------|----------|
| **`-d '字符串'`** | `--data` | 发送 body（默认像表单，`Content-Type` 常为 `application/x-www-form-urlencoded`） | 简单 POST |
| **`-d @文件`** | | 从文件读 body | POST 一大段 JSON |
| **`--data-raw`** | | 几乎照字面发送（少见细微差别） | 和 `-d` 行为不完全一样时再查文档 |
| **`--json '{...}'`** | | 发 JSON 并自动带 **`Content-Type: application/json`**（新版本 curl） | REST API |
| **`-F '字段=值'`** | `--form` | **multipart** 表单（可上传文件） | `multipart/form-data`、上传文件 |

示例：

```bash
# JSON（curl 较新版本）
curl -X POST 'http://127.0.0.1:5454/api/xxx' --json '{"name":"test"}'

# 通用写法：自己带头 + -d
curl -X POST -H 'Content-Type: application/json' \
  -d '{"name":"test"}' \
  'http://127.0.0.1:5454/api/xxx'
```

---

## URL / 查询参数

| 参数 | 作用 | 典型场景 |
|------|------|----------|
| **`-G`** | 把 `-d` 里的参数**转成 query string**（GET 带参数） | `curl -G -d 'page=1' 'http://api.test/items'` |
| URL 里直接写 | `?key=value&...` | 简单 GET 最直接 |

---

## 输出与静默

| 参数 | 作用 |
|------|------|
| **`-s`** | **静默**（不显示进度条），常与脚本配合 |
| **`-S`** | 与 `-s` 搭配时，仍显示**错误信息**（`-sS` 很常见） |
| **`-w '格式'`** | 请求结束后按**自定义格式**打印一行统计（耗时、状态码等），适合脚本 |

---

## HTTPS / 证书（进阶）

| 参数 | 作用 |
|------|------|
| **`-k`** | `--insecure`，**不校验**证书（仅调试；生产不要用） |
| **`--cacert`** | 指定信任的 CA 证书 |

---

## 和你当前后端调试最相关的组合

| 目的 | 示例思路 |
|------|----------|
| 看状态码 + 响应头 | **`curl -i`** |
| 模拟浏览器 OPTIONS 预检 | **`curl -X OPTIONS -H 'Origin: ...' -H 'Access-Control-Request-Method: POST' -i`** |
| 看请求为什么失败（DNS、TLS、重定向） | 加 **`-v`** |
| POST JSON | **`--json`** 或 **`-H Content-Type: application/json` + `-d`** |

---

## 小提示

1. **`'` 单引号**：包 URL 或 JSON，避免 shell 解析 `$`、`?` 等字符。  
2. **不确定时**：先 **`curl -v`**，信息最全（初学会有点杂，习惯就好）。  
3. **查本机 curl 支持哪些选项**：终端运行 **`curl --help`** 或 **`man curl`**。

如果你接下来固定会测「POST `/api/xxx` + JSON」，可以说一下路径，我可以按你的 `127.0.0.1:5454` 写两条可直接复制的 `curl` 模板（GET / POST 各一条）。