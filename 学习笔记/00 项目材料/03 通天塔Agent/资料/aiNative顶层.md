aiNative export 四个组件

1. 聊天面板
2. 整体生成面板
3. 聊天浮层
4. 聊天历史会话面板
5. AI - providers

## 顶层设计

```yaml
1. HandlerContext            ← 不只是"人效监听"
2. DisabledContext
3. IsPublishedContext
4. AiNativeEditorPageProvider
     └── MessageProvider（内部又拆 2 个 Context）
           ├── MessageContext         // messages: Message[]
           └── MessageDispatchContext // setMessages
5. CurrentFloorProvider（你说的"无状态"是对的，纯 props 透传）
     ├── CurrentFloorContext
     ├── CurrentFloorOrderContext
     └── SelectedViewInstContext
6. ImageModifyHistoryProvider
     └── ImageModifyHistoryContext
```

1. 通用能力 Context // 通用能力定义 onChatStart 、onChatEnd、 initPage 、startInitPage 、listenerClickHumanEfficiency
2. 是否禁用 Context
3. 是否发布 Context
4. AiNative Provider
    1. message 状态
    2. Message Context // 聊天消息组数
    3. Message dispatch Context // 修改保存信息的 set 方法
5. CurrentFloor Provider - 无状态
    1. 楼层内容 Context
    2. 楼层序号 Context
    3. 选中楼层实例 Context
6. ImageModifyHistoryProvider - 图片修改 - 好像是个 bug
    1. 图片修改历史 Context

### 这样分离的好处是

宿主状态和内部状态解耦

### 为什么 message 和 setMessage 分别是两个 Context

读写分离：
聊天框输入 setter，只订阅  `MessageDispatchContext`，messages 变了它不重渲染；消息列表只订阅  `MessageContext`，发送按钮的 dispatch 引用变化不会让它重渲染。
