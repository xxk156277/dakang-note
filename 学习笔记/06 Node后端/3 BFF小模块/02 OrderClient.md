OrderClient 是向上游发起请求，主要负责拼接上游URL、fetch、超时、解析响应

OrderClient 是上游通信适配层，不是 Express 中间件。将 fetch 从 Route 中分离，可以隔离 HTTP 细节、统一超时和异常，并通过依赖注入替换实现。

他的价值：
- 上游地址、超时和错误处理集中管理
- 多个业务模块可以复用
- Route 不依赖具体通信细节
- 测试时可以替换成假的 Client
- 将来从 HTTP 换成 RPC，只修改 Client

