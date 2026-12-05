---
tags:
  - AI
  - 面试
  - 搭建
---

### 面试问答

**面试官：你在做指令封装和视图逻辑分离时，遇到了什么问题？**

我负责把原本依赖页面组件的操作能力，改造成能够被页面、AI 和其他模块统一调用的指令。

最大的困难是，旧代码虽然写在组件里，但其中混合了业务规则、界面交互、组件生命周期和本地状态。直接移动代码会导致组件不渲染时功能失效，也容易遗漏隐藏在生命周期中的业务逻辑。

我的处理分为四步：

1. **梳理完整操作链路**

从用户点击开始，追踪校验、接口请求、状态更新和后续联动，区分哪些是业务逻辑，哪些只是弹窗、提示等界面行为。

2. **建立统一业务入口**

将业务逻辑下沉到 Saga，组件和 AI 指令都只负责传入参数并调用它，避免维护两套实现。

3. **明确状态与并发规则**

操作使用稳定标识定位目标，避免用户切换页面状态后修改错误对象。多个连续操作则通过 Saga 的并发策略，避免旧请求覆盖新结果。

4. **统一输入和返回协议**

为操作定义明确的参数、成功结果和错误码，使调用方能够等待执行完成并正确处理失败。

验证时，我重点对比改造前后的人工操作结果，并覆盖正常流程、异常参数、连续快速操作和不同页面场景，确保页面入口与 AI 入口行为一致。

最终效果是业务能力不再依赖组件是否渲染，同一套逻辑可以被多个入口复用，也降低了后续维护成本。

### ai指令封装遇到的难题

以 `changeFlexFloorStyle` 为例，旧逻辑主要存在 Flexcube 配置面板及其子组件中；
迁移目标是让面板、AI、策略等入口都能调用统一 Saga：

```text
旧方案：
Flexcube 面板组件
→ 读取 props/state
→ 请求接口
→ 转换配置
→ 调用 onBatchChange
→ 依赖组件生命周期继续处理

统一方案：
面板/AI/策略
→ dispatch EDITOR_CHANGE_FLEX_FLOOR_STYLE
→ changeFlexFloorStyle Saga
→ updateQueue
→ Redux
```

这个迁移过程的难点可以从当前代码真实结构看出来。

### 1. 找全旧逻辑非常困难

旧版“切换样式”并不是一个函数，而是分散在多个位置：

- Flexcube 面板拉取新样式数据。
- `PatternList` 处理用户点击和自动推荐。
- Panel 生命周期比较切换前后的数据。
- 根据新旧类别清理素材组。
- 配置面板处理 PC 数据转换。
- 组件通过 `onBatchChange` 写回。
- 切换后重新校验、同步多 Tab。

例如旧面板中的 `_getFlexcubeConfigData()` 会：

```ts
await flexTemplateCanvasService('query', params)
transformoConfigData(result.result.configData, data_i)
transformRowDataInPc(...)
queryKejiBubbleShow(...)
```

而 Panel 更新生命周期还会根据新旧类别清理：

```ts
productGroupId
advertGroupId
preMaterialInfo
```

如果只把接口请求迁入 Saga，表面上样式切换成功，但素材绑定、PC 转换或后续校验可能已经不同。

**解决方式：行为清单优先于代码搬迁。**

迁移前列出旧入口完整行为：

```text
前置校验
→ 清理旧错误
→ 缓存旧样式
→ 拉取目标样式
→ 转换 configData
→ 处理端差异
→ 处理素材组
→ 更新 Redux
→ 多 Tab 同步
→ UI 提示
```

每一项都必须确定新归属。

### 2. 旧逻辑依赖组件 Props 和实例方法

旧方法直接读取：

```ts
this.props.data_i
this.props.curInstance_i
this.props.globalConf_i
this.props.globalData_i
this.props.authInfo_i
this.selectConfig(...)
```

这些依赖只有面板组件渲染后才存在。

统一 Saga 无法访问 `this.props`，必须改为：

```ts
const state = yield select()
const platform = yield select(selectPlatform)
const selectedViewInst = yield select(selectSelectedViewInst)
```

当前 Saga 已通过 `validateAndGetInstance()` 读取：

- `viewInstanceDict`
- 当前或指定目标楼层
- Flexcube 模板组
- Feed 子楼层上下文

**解决方式：建立依赖替换表。**

| 旧依赖 | Saga 替代方式 |
|---|---|
| `this.props.data_i` | 从目标实例读取 `rawData` |
| `this.props.curInstance_i` | `selectRealCurrentInstance` 或 `viewInstanceKey` |
| `this.props.globalConf_i` | selector |
| `this.props.onBatchChange` | `put(UPDATE__VIEW_INSTANCE_RAWDATA)` |
| `this.selectConfig()` | 独立配置工具或 selector |
| 组件内部缓存 | 独立缓存工具 |

### 3. “当前楼层”不适合 AI 和跨模块场景

旧面板操作天然针对当前正在编辑的楼层，因此直接使用 `curInstance_i` 没问题。

AI 或策略可能希望修改非当前选中的楼层。如果 Saga 仍只读取当前楼层，会出现：

```text
AI 指定修改楼层 A
用户当前选中楼层 B
最终错误修改 B
```

当前实现后来增加了：

```ts
viewInstanceKey?: string
```

并采用：

```ts
payloadViewInstanceKey
? viewInstanceDict_i.get(payloadViewInstanceKey)
: selectRealCurrentInstance(state)
```

**解决方式：目标必须稳定标识。**

优先使用 `viewInstanceKey`，仅为兼容人工操作才回退到当前选中楼层。跨异步步骤不要依赖容易变化的 `order` 或当前选中态。

### 4. 需要同时兼容多种“切换样式”语义

旧 UI 中“切换样式”其实包含多个场景：

1. 只更换 `patternId`。
2. 更换布局并应用收藏样式 `styleId`。
3. 用完整 `instanceData` 替换配置。
4. 使用缓存快速切回旧样式。
5. 自动推荐样式。
6. Feed、多 Tab 或布局子楼层切换。

因此统一 Saga 的参数不断扩展为：

```ts
patternId
styleId
instanceData
methodType
ihubMethodType
updateFloorStyleFrom
viewInstanceKey
useCachedConfig
showLoading
```

**解决方式：先定义场景矩阵和字段优先级。**

当前 Saga 已明确区分：

```text
pattern 未变且无 styleId/instanceData → 无需操作
pattern 未变但有 styleId/instanceData → 直接应用样式
pattern 变化 → 完整执行样式切换
```

如果没有这个矩阵，Saga 很容易成长为无法理解的条件分支集合。

### 5. 配置转换逻辑仍然依赖旧面板模块

统一 Saga 已经独立，但仍复用了旧面板中的函数：

```ts
transformoConfigData
queryMaterialParam
getFlexcubeStyleInfo
```

这是一种务实迁移，但也意味着 Saga 仍间接依赖 UI 目录。

问题是这些函数未来可能为了面板展示而变化，影响无 UI 指令调用。

**解决方式：分阶段提纯。**

第一阶段先复用旧函数，确保行为一致；第二阶段再将纯业务能力下沉到：

```text
Flexcube service / transformer / domain utils
```

面板和 Saga 都依赖这些纯函数，而不是 Saga 反向依赖面板组件目录。

### 6. 组件生命周期中的隐式逻辑容易丢失

旧面板会在 Props 变化时比较旧数据和新数据，从而：

- 清理不兼容素材组
- 重置特殊字段
- 触发重新验证
- 调整 PC 数据

Saga 写入 Redux 后，如果面板没有渲染，这些生命周期不会执行。

当前统一 Saga 为此显式加入：

- `cleanupOldStyle()`
- `applyStyleById()`
- `syncMultiTabFields()`
- `transformMaterial()`
- 素材组和 `serviceParam` 处理

**解决方式：所有影响数据正确性的生命周期逻辑必须下沉。**

判断标准：

```text
组件不渲染时，不执行它会不会导致保存数据错误？
```

会导致错误的逻辑属于业务逻辑，必须进入 Saga、Service 或纯函数；仅控制展示的逻辑继续留在组件。

### 7. 更新需要统一且保持原子性

旧逻辑可能多次调用：

```ts
onBatchChange(...)
onChange(...)
```

如果统一 Saga 在执行过程中连续写入：

```text
先更新 patternId
再更新 configData
再清理素材组
```

中间状态可能被其他 Saga、组件生命周期或自动保存观察到。

当前实现通过 `pendingUpdateQueue` 收集变更：

```ts
pendingUpdateQueue.push(...styleUpdateQueue)

yield put({
type: EDITOR.UPDATE__VIEW_INSTANCE_RAWDATA,
payload: { updateQueue: pendingUpdateQueue },
})
```

**解决方式：尽量先计算，最后统一下发。**

不过当前 `cleanupOldStyle()` 仍可能提前派发素材清理更新，所以它还不是严格事务。如果后续要求完全原子，需要将清理更新也收集进同一个队列。

### 8. 并发语义需要重新选择

旧 UI 通常依靠按钮 loading、防重复点击等方式限制并发。AI 调用不会天然受这些 UI 限制。

当前 watcher 使用：

```ts
takeLatest(EDITOR_CHANGE_FLEX_FLOOR_STYLE, changeFlexFloorStyle)
```

新请求会取消旧请求，避免旧样式请求最后覆盖新选择。

但它存在两个问题：

- 不同楼层同时切换样式，也会互相取消，因为 `takeLatest` 按 action type 全局生效。
- 被取消 Saga 可能没有调用旧 action 的 `result()`，导致旧指令等待超时。

**更合适的解决方案：按楼层 Key 管理并发。**

```text
同一 viewInstanceKey：latest wins
不同 viewInstanceKey：允许并发
```

同时在 `finally` 中通过 `cancelled()` 返回明确的取消结果。

### 9. 人工入口和指令入口需要行为一致

迁移时最容易出现：

```text
面板点击切换：保留素材、展示正确提示
AI 指令切换：素材丢失、返回另一套错误文案
```

当前 `applyStyleById()` 中多处注释明确写着：

```text
与 Panel.onPortalCollectClick 保持一致
与面板行为一致
```

这说明开发过程中确实需要持续追赶旧入口行为。

**解决方式：先让人工入口调用统一 Saga。**

理想状态：

```text
面板点击 ─┐
AI 指令 ──┼→ changeFlexFloorStyle Saga
策略操作 ─┘
```

而不是面板继续走旧逻辑、Saga 手工复制一套。

### 10. 错误和提示协议需要重新设计

旧组件直接使用：

```ts
Messages.error(...)
intl.formatMessage(...)
```

统一 Saga 需要返回：

```ts
{
subCode,
message,
data,
}
```

当前 Saga 中存在多个错误码：

```text
400 参数或业务状态错误
401 获取样式数据失败
403 样式校验失败
404 目标楼层不存在
500 内部异常
```

同时还有不少硬编码中文。

**解决方式：区分协议消息与 UI 提示。**

- Saga 返回稳定错误码和可展示消息。
- UI 决定使用 Toast、弹窗还是静默处理。
- 迁移时对齐旧面板所有提示和 i18n，不能只迁业务判断。

### 推荐迁移步骤

针对这类项目，比较稳妥的顺序是：

```text
1. 以旧面板为人工真源，整理行为和场景矩阵
2. 给目标楼层、参数优先级、返回值定义明确契约
3. 提取无 UI 的 service、selector、transformer
4. 编写统一 Saga，先复用旧纯函数保证行为一致
5. 使用 updateQueue 收敛写入
6. 让旧面板改为调用统一 Saga
7. 对比新旧入口结果
8. 最后增加薄指令 execute
9. 补并发取消、超时和失败返回
10. 再逐步清理旧组件中的重复业务逻辑
```

`changeFlexFloorStyle` 当前已经实现了统一 Saga、目标 Key、缓存、样式应用、多 Tab 同步和协议返回，但仍能看到迁移中的典型遗留：Saga 依赖旧面板工具、部分更新不是完全原子、全局 `takeLatest` 粒度较粗、取消请求没有明确响应。这些正是此类指令化改造最需要持续收敛的地方。

### 难点问答
[规则自检] 已读 AGENTS.md：是；已读架构快照：是；已加载专题文档：`babel-command-development/SKILL.md`、`floor-architecture.md`；已扫问题索引：是（命中 2，需验证新旧链路提示文案一致）；改动边界：仅限用户请求

### 面试问题

**你在做指令封装和 Saga 逻辑、视图分离时，遇到了什么问题？如何分析、解决和验证？**

### 标准回答

我参与过搭建器操作能力的指令化改造。改造目标是将原来只能通过 UI 组件触发的楼层操作，封装为 AI、策略模块和人工界面都可以复用的标准指令。

例如“切换灵活楼层样式”原来主要由配置面板组件完成：

```text
用户点击样式
→ 组件读取 props、state
→ 调接口
→ 转换配置
→ 调用 onBatchChange
→ 依赖组件生命周期完成素材同步和校验
```

这导致组件没有渲染时，AI 无法完整执行这项能力。

#### 遇到的问题

最大的难点不是把代码移动到 Saga，而是识别并解除业务逻辑对 UI 运行环境的隐式依赖。

主要有四类问题：

1. **逻辑分散**

切换样式涉及接口请求、配置转换、素材组清理、多 Tab 同步和错误处理，分散在多个组件方法和生命周期中。

2. **依赖 Class 实例**

旧逻辑依赖：

```ts
this.props.data_i
this.props.curInstance_i
this._onPropertyChange()
this._getRealCurrentInstance()
```

AI 调用时没有对应的组件实例。

3. **目标和上下文不明确**

UI 点击天然操作当前楼层，但 AI 可能需要修改指定楼层。如果仍然读取当前选中楼层，异步执行期间用户切换楼层后可能修改错误目标。

4. **并发与异步返回问题**

普通 Redux `dispatch` 无法等待 Saga 完成。多次样式切换还可能出现旧请求后返回、覆盖新请求的问题。

### 如何分析

我首先没有直接搬代码，而是以旧面板操作为人工真源，整理完整行为链路：

```text
参数校验
→ 定位目标楼层
→ 清理旧错误和素材绑定
→ 获取缓存或请求新样式
→ 转换 configData
→ 处理端和嵌套楼层差异
→ 更新楼层数据
→ 多 Tab 同步
→ 返回执行结果
```

然后将原有依赖分类：

| 原依赖 | 分析结果 |
|---|---|
| `this.props` 中的 Redux 数据 | 使用 Saga `select` 和 selector 替代 |
| `_getRealCurrentInstance()` | 使用统一的真实楼层 selector |
| `_onPropertyChange()` | 使用统一 `updateQueue` 更新链路 |
| Toast、弹窗、面板状态 | 保留在 UI 层 |
| 组件生命周期中的数据修复 | 下沉到 Saga 或纯函数 |
| DOM、Ref 相关操作 | 不进入无 UI 指令能力 |

同时定义了明确的指令契约：

```ts
{
patternId,
viewInstanceKey?,
styleId?,
instanceData?,
useCachedConfig?,
showLoading?,
}
```

其中目标楼层优先使用稳定的 `viewInstanceKey`，仅为兼容人工操作才回退到当前选中楼层。

### 如何解决

#### 1. 建立统一 Saga 入口

指令层保持很薄，只负责统一协议和异步 dispatch：

```ts
const changeFlexFloorStyle = async (payload, tools) => {
return tools.dispatch({
type: EDITOR_CHANGE_FLEX_FLOOR_STYLE,
payload,
})
}
```

人工页面、AI 和策略模块最终复用同一个 Saga。

#### 2. 拆分 Saga 职责

为了避免产生新的超大函数，将逻辑拆分为：

```text
validation.ts   参数和目标楼层校验
cleanup.ts      清理旧样式状态
updateData.ts   获取并转换样式数据
applyStyle.ts   应用收藏样式或实例配置
sync.ts         多 Tab 字段同步
index.ts        主流程编排
```

#### 3. 使用 UpdateQueue 统一写入

业务函数不直接修改 Redux State，而是返回更新描述：

```ts
{
key: viewInstanceKey,
propName: 'configData',
val: newConfigData,
}
```

主 Saga 收集更新后统一派发：

```ts
yield put({
type: EDITOR.UPDATE__VIEW_INSTANCE_RAWDATA,
payload: { updateQueue },
})
```

这样可以复用原有的权限校验、`needSave` 标记和 Immutable reducer 更新链路。

#### 4. 支持 Saga 异步返回

指令系统为 action 注入 `result` 回调：

```ts
const result = getResultApi(action)
```

Saga 完成后调用：

```ts
result({
subCode: 0,
message: '切换样式成功',
})
```

调用方因此可以：

```ts
const response = await tools.dispatch(action)
```

#### 5. 处理并发

切换样式使用 `takeLatest`，保证连续切换时旧任务不会在最后覆盖最新选择。

不过我也识别到，全局 `takeLatest` 会导致不同楼层之间互相取消。更完善的方案是按 `viewInstanceKey` 做 latest-wins，并在任务取消时返回明确结果，避免调用方等待超时。

### 如何验证

验证分为四层。

#### 指令协议验证

- 正确参数能够成功执行。
- 缺少 `patternId` 返回明确错误。
- 目标楼层不存在、楼层类型不支持时正确失败。
- `subCode/message/data` 与指令 `spec` 一致。

#### 新旧入口一致性验证

对比人工面板和 AI 指令执行后的楼层数据：

- `configData` 是否一致。
- `patternId/libraryStyleId` 是否正确。
- 商品组、广告组是否正确保留或清理。
- 原有错误信息是否正确删除。
- 提示文案和错误消息是否一致。

#### 状态链路验证

- 更新是否通过 `updateQueue` 写入目标楼层。
- 是否正确设置 `needSave`。
- 是否没有修改其他楼层。
- 多 Tab 子楼层字段是否正确同步。
- 指令完成时，Saga 是否调用 `result()`。

#### 场景与回归验证

- 普通 Flexcube 楼层。
- Feed、多 Tab 和布局子楼层。
- 缓存命中与接口请求路径。
- 连续快速切换样式。
- H5、WQ、PC 受影响路径。
- 人工入口、AI 入口和策略入口。

### 最终总结

这个项目让我认识到，指令化改造的核心不是“把组件方法搬进 Saga”，而是：

> 识别组件中隐含的业务编排、上下文和并发控制，将其改造成具有明确输入、输出、目标和失败语义的无 UI 能力。

我采用的原则是：

```text
业务规则下沉
UI 反馈留在视图层
State 通过 selector 读取
数据通过 updateQueue 写入
异步通过 result 协议返回
所有入口复用同一 Saga
```

这样既支持了 AI 和跨模块调用，也降低了后续维护多套业务逻辑的成本。

