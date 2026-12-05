# React 发展

react15中，协调器会同步递归遍历组件，该过程不可中断，如果组件嵌套层级过深入，就会造成卡顿

react16中，

第一，引入了fiber架构，ELement会被转移成Fiber链式节点，将每个节点分割成独立单元，实现任务可中断可恢复；配合requestIdleCallback，在浏览器空闲时处理；

第二，采用了双缓存树，通过diff算法，判断每个节点是否可以复用，并打上tag；最终通过更改根节点root指向，完成fiber树的更新；

React 18 19

并发更新，自动优化react

  

# React整体流程

```
JSX（语法糖）
    ↓ Babel/tsc 编译
React.createElement('div', ...)（函数调用）
    ↓ 执行返回
React Element（虚拟 DOM，纯 JS 对象）
    ↓ beginWork 协调
Fiber 节点（可中断的架构单元）
    ↓ completeWork + commit
真实 DOM
```

### Mount 首次渲染全流程（Render + Commit + 全部Hook逻辑嵌入，弱化类组件）

```Plain
开始 render 调度
        ↓
【beginWork 向下前序遍历】
    父 Fiber.beginWork
        ↓ Diff 协调（新旧Fiber，旧为null）
        ↓ 创建子Fiber，打上 Placement 新增标记
        ↓ 执行当前函数组件代码，按书写顺序构建Hook单向链表
            ↓ useState：新建Hook节点，memoizedState存放初始值，初始化更新队列queue
            ↓ useRef：新建Hook节点，memoizedState = { current: 初始值 }，数据跨渲染持久化
            ↓ useMemo：执行计算函数，结果+依赖数组存入Hook.memoizedState缓存
            ↓ useLayoutEffect：创建Effect对象（回调、依赖、清理函数），当前Fiber标记Update副作用
            ↓ useEffect：创建Effect对象（回调、依赖、清理函数），暂不打标记，等待completeWork处理
        ↓ 递归执行 子 Fiber.beginWork
            ↓ 叶子节点无后代，向下遍历终止
        ↓
【completeWork 向上回溯】
    叶子 Fiber.completeWork
        1. 创建真实DOM dom = document.createElement
        2. 全量对比props，初始化DOM属性、style、事件
        3. 处理ref、文本节点
        4. 函数组件：遍历Hook链表，useEffect依赖发生变化，给当前Fiber打上Passive副作用标记
        5. 生成当前Fiber局部 firstEffect / lastEffect
    ← 回溯上层父节点
    父 Fiber.completeWork
        6. 先拼接所有子节点的 effect 链表到自身局部effect
        7. 处理当前节点DOM属性、副作用标记
        8. 父自身useEffect/useLayoutEffect副作用追加到effect链表尾部
        9. 不断向上合并，最终所有effect汇总到 root.firstEffect（全局effectList）
        ↓
render阶段结束
    ↓
进入commit阶段（不可中断，遍历effectList顺序：子→父）

【commitBeforeMutationEffects｜DOM修改前】
    正向遍历全局effectList
        1. 收集所有带Passive标记的Fiber（对应useEffect）
        2. 将所有useEffect回调、清理函数批量存入浏览器微任务队列，等待页面绘制后执行

【commitMutationEffects｜DOM增删改阶段】
    1. 处理Placement标记：把DOM节点插入父容器，初始化DOM属性
    2. 绑定useRef中DOM实例，给ref.current赋值
    3. 执行DOM挂载相关原生操作

【commitLayoutEffects｜DOM挂载完成后】
    正向遍历全局effectList
        1. 再次绑定DOM Ref
        2. 同步执行useLayoutEffect回调函数

commit阶段结束
    ↓
浏览器完成页面像素绘制
    ↓
主线程空闲，执行微任务队列中所有useEffect回调（执行顺序：子组件 → 父组件）
```

  

### Update 更新渲染全流程（Render + Commit + 全部Hook逻辑嵌入，弱化类组件）

```Plain
开始 render 调度
        ↓
【beginWork 向下前序遍历】
    父 Fiber.beginWork
        ↓ Diff 协调新旧Fiber
        ↓ 可复用Fiber打Update标记 / 新增打Placement / 废弃节点加入deletedFibers列表
        ↓ 执行当前函数组件代码，按固定顺序复用上一轮Hook链表
            ↓ useState：按顺序取出对应Hook，从更新队列计算最新state，更新memoizedState
            ↓ useRef：复用原有Hook，memoizedState内current值保留，全程不会重置
            ↓ useMemo：对比依赖数组，依赖不变复用缓存值；依赖变更则重新计算并更新缓存
            ↓ useLayoutEffect：对比依赖，依赖变化则生成新Effect对象，Fiber保留Update副作用标记
            ↓ useEffect：缓存回调、依赖、上一轮清理函数，等待completeWork判断是否需要标记Passive
        ↓ 递归执行 子 Fiber.beginWork
            ↓ 叶子节点无后代，向下遍历终止
        ↓
【completeWork 向上回溯】
    叶子 Fiber.completeWork
        1. Host组件：新旧props全量Diff，生成DOM属性更新payload
        2. 处理ref、文本节点最新数据
        3. 函数组件：遍历Hook链表，useEffect依赖改变则当前Fiber打上Passive副作用标记
        4. 生成当前Fiber局部 firstEffect / lastEffect
    ← 回溯上层父节点
    父 Fiber.completeWork
        5. 先拼接所有子节点的 effect 链表到自身局部effect
        6. 处理当前节点DOM属性、副作用标记
        7. 父组件Hook产生的副作用追加到effect链表尾部
        8. 不断向上合并，所有effect汇总到 root.firstEffect（全局effectList）
        ↓
render阶段结束 → 进入commit阶段（遍历顺序：子→父）

【commitBeforeMutationEffects｜DOM修改前】
    正向遍历全局effectList
        1. 收集所有Passive标记的Fiber
        2. 将useEffect上一轮清理函数、新副作用回调存入微任务队列

【commitMutationEffects｜DOM增删改阶段】
    1. 优先遍历deletedFibers：执行组件卸载，执行useEffect上一轮清理函数、解绑事件、清空ref
    2. 遍历effectList：根据payload更新DOM属性、样式、事件；更新DOM绑定的useRef值

【commitLayoutEffects｜DOM更新完成后】
    正向遍历全局effectList
        1. 刷新DOM Ref绑定
        2. 同步执行useLayoutEffect最新回调
        3. useMemo复用render阶段缓存结果，无需重新计算

commit阶段结束 → 浏览器页面重绘完成
        ↓
主线程空闲：先执行useEffect旧清理函数，再执行新副作用回调（子组件优先执行）
```

### 各Hook执行阶段总览

|   |   |   |
|---|---|---|
|Hook|主要处理阶段|Commit阶段行为|
|useState|beginWork（构建/复用Hook链表、计算最新state）|仅在mutation阶段触发DOM更新，无直接回调执行|
|useRef|beginWork持久化存储，mutation/layout阶段绑定DOM实例|仅赋值ref.current，无回调执行|
|useMemo|beginWork依赖对比、缓存计算结果|Commit阶段不执行任何逻辑，直接复用缓存值|
|useLayoutEffect|beginWork创建Effect、打Update标记|commitLayoutEffects同步执行（子→父）|
|useEffect|beginWork创建Effect，completeWork打Passive标记|存入微任务，页面绘制后异步执行（子→父）|

  

### 背诵版

Mount 阶段分为 render、commit 两大阶段：

1. render 阶段通过深度优先遍历，先执行`beginWork`向下递归：新建 Fiber 并标记 Placement，顺序初始化 Hook 生成 Hook 链表，递归遍历至叶子节点。
    
2. 随后向上回溯执行`completeWork`：Host 组件创建 DOM、生成属性更新 payload，缓存 ref；根据 Hook 依赖给 Fiber 打上 Update（useLayoutEffect）、Passive（useEffect）副作用标记；逐层向上合并子节点 effect 链表，最终生成全局 effectList。
    
3. commit 阶段分三步：DOM 修改前收集所有 useEffect 存入微任务；DOM 变更阶段根据 payload 完成 DOM 挂载与属性初始化；DOM 渲染完成后绑定 ref、同步执行 useLayoutEffect。
    
4. 浏览器页面绘制完成后，异步执行微任务队列中的所有 useEffect 回调。
    

  

Updata阶段

一、beginWork（向下前序遍历）

通过 Diff 复用旧 Fiber，分别打上 `Update/Placement/Deletion` 标记； 按顺序复用上一轮 Hook 链表，依次处理 `useState/useRef/useMemo/useLayoutEffect/useEffect`，依赖变化的副作用先创建 Effect 对象； 递归遍历直到叶子节点。

二、completeWork（向上后序回溯）

Host 组件对比新旧 props，生成属性更新 payload，缓存最新 ref 与文本；

依赖变化的 `useEffect` 给 Fiber 打上 `Passive` 标记；

逐层合并子节点 effect 链表，自身副作用追加到链表末尾，最终汇总生成全局 `effectList`。

三、commit 三阶段（遍历顺序：子→父）

1. DOM 修改前：遍历 effectList，收集 `Passive` 副作用，将 useEffect 清理函数、新回调放入微任务队列。
    
2. DOM 增删改：先处理删除节点做卸载清理，再根据 payload 完成 DOM 新增、属性更新。
    
3. DOM 操作后：绑定 ref，同步执行 `useLayoutEffect`。
    

浏览器重绘后，主线程空闲执行微任务，先执行旧 useEffect 清理函数，再执行新的 useEffect。

  

# Mount vs Update 核心差异对比表

Mount首次渲染 vs Update更新渲染 完整差异对比（含Commit三阶段）

## 一、beginWork 阶段差异（向下遍历）

|维度|Mount 首次渲染|Update 更新渲染|
|---|---|---|
|Fiber 处理|无旧Fiber，**全部新建**，统一打 Placement|Diff 复用旧Fiber，打 Update / Placement / Deletion|
|Hook 链表|**全新创建 Hook 链表**|**复用旧Hook链表**，严格顺序复用，不重建|
|useState|初始化 state、创建更新队列|根据队列计算最新 state，状态复用|
|useRef|新建 { current: 初始值 }|复用原ref对象，数据永久保留|
|useMemo|首次执行、缓存结果|依赖不变复用缓存，变化重新计算|
|Effect|创建 useEffect / useLayoutEffect 初始Effect对象|对比依赖，**变化才更新Effect**|

## 二、completeWork 阶段差异（向上回溯）

|维度|Mount 首次渲染|Update 更新渲染|
|---|---|---|
|DOM 处理|创建真实 DOM（createElement）|复用旧 DOM，不新建|
|Props 处理|无旧props，全部属性写入payload（初始化）|全量Diff，**只记录变化属性**生成更新payload|
|ref|缓存ref引用，等待commit绑定DOM|更新最新ref引用，记录ref是否切换|
|useEffect 标记|默认打上 Passive|**依赖变化才打 Passive**|
|effectList|逐层合并子effect，生成完整全局effectList|同样合并逻辑，**删除节点不进effectList**|

## 三、Commit 三阶段 完整差异

### 1. commitBeforeMutation（DOM 更新前）

|阶段行为|Mount|Update|
|---|---|---|
|Passive收集（useEffect）|收集所有首次Effect，放入微任务|收集Effect，**先缓存旧清理函数**|
|DOM状态|页面无DOM，准备首次挂载|DOM已存在，准备局部更新|

### 2. commitMutation（DOM 更新中 / 增删改）

|阶段行为|Mount|Update|
|---|---|---|
|删除节点处理|无删除节点|遍历 deletedFibers：执行卸载、清理Effect、清空ref、解绑事件|
|DOM操作|执行 appendChild **首次挂载DOM**|根据payload更新属性、移动DOM、局部更新|
|ref行为|只缓存，不赋值|切换ref时先清空旧ref.current|

### 3. commitLayout（DOM 更新后）

|阶段行为|Mount|Update|
|---|---|---|
|ref 绑定|**首次赋值 ref.current = DOM**|更新最新DOM到ref.current|
|useLayoutEffect|执行首次挂载回调|**依赖变化才执行**更新回调|

## 四、浏览器渲染后（微任务）最终差异

|行为|Mount|Update|
|---|---|---|
|useEffect 执行|只执行新回调，无清理|**先执行旧清理函数 → 再执行新回调**|

  

  

# 为什么有Hook产生｜Hook产生的背景

1. class语法，相关的逻辑分散在不同的生命周期里，而同一个生命周期，又聚合了不相关的逻辑，导致逻辑复杂分散
    
2. 采用class继承的组件，容易层层嵌套
    
3. this理解成本高
    

  

# Hook的优点

hook让函数组件拥有状态，并且可以按照业务逻辑进行封装和复用

  

# 为什么Hook不能放在条件语句中

react不是依靠hook名称识别hook，而是通过调用顺序识别；他只知道当前是第几个调用的hook

  

# Hook链表

函数组件每次执行渲染时，内部会维护一个单向链表来按顺序存放当前组件所有调用的 `useState / useEffect / useRef / useMemo` 等 Hook，这个链表就叫 Hook 链表。

  

每个函数组件对应一个 `Fiber` 节点：

- `Fiber.memoizedState`：Hook 链表的头指针，指向当前组件第一个 Hook 对象
    
- 每一个 Hook 对象结构大致：
    

```JavaScript
{
    memoizedState: 保存当前Hook的数据（state、ref值、effect副作用队列等）,
    queue: 更新队列（useState的dispatch队列）,
    next: 指向下一个Hook，没有则为null
}
```

多个 Hook 通过 `next` 串联形成单向链表：`Fiber.memoizedState → Hook1.next → Hook2.next → Hook3.next → null`

  

### 首次渲染（mount）

- 组件第一次执行，`fiber.memoizedState = null`
    
- 每调用一次 Hook，创建一个新 Hook 对象，依次通过 `next` 挂载到链表上
    
- 最终头节点赋值给 `fiber.memoizedState`
    

  

### 更新渲染（update）

- 再次执行函数组件，从上一次 `fiber.memoizedState` 拿到旧 Hook 链表
    
- 按顺序遍历旧链表，取出对应 Hook 的状态、依赖、副作用
    
- 复用旧 Hook 对象，只更新内部数据，不会新建链表（大部分情况）
    
- 保证每次相同位置拿到同一个 Hook 的数据
    

  

### 不同Hook在链表中存了什么

同一个链表结构，不同 Hook 节点存的数据不一样：

1. `useState`：`memoizedState` = 当前 state 值
    
2. `useRef`：`memoizedState` = `{ current: xxx }`
    
3. `useEffect/useLayoutEffect`：`memoizedState` = 副作用链表（保存回调、依赖、清理函数）
    
4. `useMemo/useCallback`：`memoizedState` = 缓存的值 + 依赖数组