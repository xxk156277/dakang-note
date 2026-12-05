
```
这也是我这轮面试里被问得很深的一块：

Context Engineering / Memory / RAG / Embedding / 
Retrieval / Rerank / Context Compression / Progressive Disclosure

本质上都在解决同一个问题： 

Agent 怎么在有限的 Context Window 里，操作远大于 Context 的信息。

比如 Tool 一次返回几十 MB 的日志、JSON、文件怎么办？ 你不可能全部塞给模型。

可能需要 Sandbox、Artifact、grep、Python、Embedding Retrieval…… 
所以 RAG 只是这里面的一个解法。
```