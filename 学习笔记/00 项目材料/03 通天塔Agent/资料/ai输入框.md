`CommonComposer` 是 aiNative 的**通用输入框组件**（被 ChatPanel / ChatPopover / PageGenerator / Dacu 复用），靠 props 适配不同业务。结构上分 5 个部分：

## 一、文件骨架（5 段）

```
1) Props 接口  (40-71)        ← CommonComposerProps，20+ 配置项
2) 内部状态    (96-170)       ← value / innerKey / isFocused / context / 派生态
3) 行为 hooks  (172-248)      ← handleSend / handleRefine / 快捷键 Enter
4) UI 布局     (254-377)      ← ComposerContainer 包裹的 4 个区块
5) forwardRef 包装 (381-385)  ← 让父组件能拿到 ref.flash() 等
```

## 二、UI 布局是一个"四层三明治"

```
┌─ ComposerContainer ──────────────────────────────────┐
│                                                      │
│  ① 附件区   ImageUploader              （可选显示）  │
│                                                      │
│  ② 输入区   InputArea  (Slate 富文本/普通文本)        │
│                                                      │
│  ③ 操作栏   [actionBar][RefineButton][ModalSwitch]   │
│             ─────────────────  [CancelButton 或     │
│                                   SenderButton]      │
│                                                      │
│  ④ 底部     Divider + footer            （可选显示） │
│                                                      │
└──────────────────────────────────────────────────────┘
```

每个区块都可以被 props 关掉或替换：

| 区块 | 显示条件 | 自定义点 |
|---|---|---|
| ImageUploader | `showImageUploadButton` | — |
| InputArea | 始终（loading 时显示 LoadingOutlined） | `placeholder`、`initialValue` |
| RefineButton | `showRefineButton && canDoRefine` | — |
| ModalSwitch | `ModalSwitchProps` 给了 | — |
| 发送按钮 | running 时 `CancelButton`，否则 `SenderButton` | `customSenderButton` 全替换 |
| footer | `footer` 给了 | 可传函数动态算 |

## 三、内部状态都在管什么

| 状态 | 用途 |
|---|---|
| `value: ComposerValue` | **真正的输入值**：`{ text, context }`（text 可以是 string 或 richText） |
| `innerInitialValue` | 给 InputArea 的"初始值"，被 `innerKey` 控制重挂载用 |
| `innerKey` | 让 Slate 重建：因为 Slate 只读一次 initialValue |
| `isFocused` | 控制外框发光（GlowOutline）、决定是否响应 Enter |
| `isUploading` | 图片上传中禁止发送 |
| `inputContext` | 给 ModalSwitch 这种"模态切换"存的额外参数，发消息时拼到 context |
| `refining` | 润色中（来自 `useRefine`） |
| `canSend` | 派生态：非空 + 非上传中 + 非运行中 + 非禁用 + 非润色中 |

## 四、关键流程

### 1. 发送 `handleSend`（172-206）

```
Enter键 / 点发送 → handleSend
  ├─ 校验 canSendRef（一票否决）
  ├─ 拼装 value：合并 valueRef + inputContext → ComposerValue
  ├─ onSend?.(value)              ← 把值抛给父组件
  ├─ composerRef.clear()          ← 清空 Slate
  └─ trackLog（埋点 chatPanel/chatPopover 区分 position 0/1）
```

### 2. 润色 `handleRefine`（246-248）

```
点 RefineButton → refineFn(value)
  → useRefine.onSuccess → setValue + setInnerInitialValue + innerKey++
```

### 3. Enter 快捷键（208-218）

document 级监听，**有焦点时才响应**（用 `isFocusedRef` 而不是 `isFocused`，避免 stale closure）。

## 五、`from` 这个 prop 是个分发开关

```ts
from?: "chatPanel" | "chatPopover" | "pageGenerator" | "Dacu"
```

它在三处分支里用到：

- **`type` 传给 ComposerContainer**：决定外观（`pageGenerator` / `plain` / `common` 三种壳）
- **埋点 position**：chatPanel=0、chatPopover=1
- **`useRefine`**：润色服务可能按场景区分模板

可以理解为 `from` 是 **多业务复用的"标签"**，让同一个组件长出不同的样子和行为。

## 六、一句话总结

> 一个**高度可配置的"输入框总装件"** —— 把 `ImageUploader + InputArea + Composer 操作栏 + footer` 按场景拼起来，对外提供 `onSend / onCancel / initialValue / status` 这套契约；通过 `from` 标签和大量布尔开关让 ChatPanel / ChatPopover / PageGenerator / Dacu 复用同一份代码。