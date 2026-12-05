OpenCode 的 `ToolOutputStore` 不是通用对象存储，而是一个**超大 Tool 文本输出的限流与临时落盘模块**。它解决的是：既不能把几十万字符全部发给模型，也不能直接截断后丢失原始证据。

## 1. 模块位置

核心文件：

- [tool-output-store.ts (line 13)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/core/src/tool-output-store.ts:13)
- [tool/registry.ts (line 65)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/core/src/tool/registry.ts:65)
- [message-updater.ts (line 297)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/core/src/session/message-updater.ts:297)

主链如下：

```
Tool.execute
    ↓ 返回 ToolOutput
ToolRegistry.settle
    ↓
ToolOutputStore.bound
    ├─ 未超限：原样返回
    └─ 超限（超过2000行、超过50KB）：
        1. 全文写入本地文件
        2. 生成“头部 + 截断标记 + 尾部”预览
        3. 返回 outputPaths
    ↓
Session保存预览和文件路径
    ↓
模型只看到有限内容
```

## 2. 什么情况下落盘

默认阈值：

- 超过2000行；
- 或超过50KB。

任一条件满足，就会落盘。阈值可以通过 `tool_output.max_lines` 和 `tool_output.max_bytes` 配置。[tool-output.ts (line 6)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/core/src/config/tool-output.ts:6)

它处理的是所有文本片段拼接后的总内容，不是分别判断每个片段。

## 3. 保存了什么

超限后分成两份：

### 完整内容

写到：

```
Global.data/tool-output/tool_<唯一编号>
```

默认通常位于：

```
~/.local/share/opencode/tool-output/
```

实际路径受 `XDG_DATA_HOME` 影响。

### 模型可见预览

按字符和行数共同限制，保留：

```
日志开头

... output truncated; full content saved to <path> ...

日志结尾
```

保留尾部很重要，**因为命令失败、堆栈和退出原因通常出现在日志末尾**。[tool-output-store.ts (line 74)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/core/src/tool-output-store.ts:74)

原有图片、文件等媒体内容不会被这套文本规则截断。

## 4. Session保存什么

Tool成功后，Session中的 Tool状态会保存：

- `structured`
- 有限的 `content`
- `outputPaths`
- `result`
- 完成时间

见 [session-message.ts (line 95)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/schema/src/session-message.ts:95)。

因此重建 Context 时，模型主要看到有限预览；Session仍知道完整输出文件在哪里。

注意：OpenCode目前没有独立的 `read_artifact(artifactId)` API，保存的是本地路径。需要再次查看时，本质上仍通过文件读取能力访问该路径。

## 5. 生命周期

完整文件默认保留7天：

- 每小时执行一次清理扫描；
- 根据文件修改时间判断；
- 只删除以 `tool_` 开头的过期文件；
- 不会因为删除 Session 就立即级联删除。

因此：

```
Session生命周期 ≠ Tool输出文件生命周期
```

7天后，Session可能还保留 `outputPaths`，但对应文件已经不存在。[tool-output-store.ts (line 176)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/core/src/tool-output-store.ts:176)

## 6. 失败策略

如果输出已经超限，但完整内容无法落盘，例如磁盘满或目录不可写，模块会让 Tool结算失败，而不是只返回一个丢失大量信息的截断结果。

这是一个重要不变量：

> 无法保留完整证据时，不能假装 Tool Result 已被可靠保存。

相关测试见 [tool-output-store.test.ts (line 147)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/core/test/tool-output-store.test.ts:147)。

## 7. 当前边界

源码确认，但本轮没有运行测试：

- 它是本机文件存储，不支持跨机器恢复；
- 文件没有按 Session建立独立目录；
- Session主要保存路径，没有内容Hash；
- 保留期按修改时间计算，不按最后读取时间；
- 它限制的是模型可见文本，`structured` 元数据仍会保留，因此不等于完整解决Session膨胀；
- 媒体内容不走这套50KB限制。

面试时可以概括为：

> OpenCode在Tool结算层加入输出治理。小结果直接回填，大文本将全文落盘，并向模型提供首尾预览及文件引用；Session保存受限内容和引用，后台按TTL清理。这避免Context被大输出撑爆，同时保留短期可追溯证据，但它仍是本地临时存储，不是持久化、跨节点的通用Artifact系统。

理解题：如果Session在第8天恢复，此时 `outputPaths` 对应文件已经清理，Agent还能依据历史中的 `completed` 状态声称“任务结果已验证”吗？为什么？