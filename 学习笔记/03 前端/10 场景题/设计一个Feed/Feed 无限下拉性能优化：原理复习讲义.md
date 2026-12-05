
本文是复习用知识点文档，不要求背代码。核心问题是：用户不断下拉时，请求、React、布局、图片和 DOM 如何共同消耗浏览器资源？

```text
请求数据 → React 更新 → DOM/布局 → 图片解码 → 绘制 → 内存增长
```

当前项目用四个路由观察这条链：`/shop`（1000 条一次渲染）、`/shop/infinite`（分页触底）、`/shop/optimized`（图片与请求优化）、`/shop/virtualized`（Masonic 虚拟化）。

## 1. 用 Chrome DevTools 建立基线

### 核心原理

“滚动卡顿”只是结果，可能来自 JavaScript、React 协调、样式计算、Layout、Paint 或图片解码。优化前必须先知道哪类工作占主要时间。

### 怎么判断

|   |   |   |
|---|---|---|
|现象|优先怀疑|继续观察|
|同一 page 请求多次|observer 或请求层|参数、并发时间线|
|Scripting/Long Task 高|React 更新或计算|React Profiler|
|Layout 高|高度变化、瀑布流重排|图片加载前后布局|
|Paint 高|图片、阴影、复杂样式|Paint 分块和图层|
|DOM 持续增长|没有窗口化|Elements 节点数|
|Heap 不回落|引用、监听器、图片缓存|Heap Snapshot|

### 公平条件

用生产构建和生产服务器，固定 viewport、CPU/Network 限速、滚动路径、滚动时长和已加载商品数。

例如 `/shop` 已有 1000 条，而另一个路由只有 24 条时，不能把结果直接归因于虚拟化。

### 当前项目

基线实现位于 `src/app/shop/page.tsx`。性能指标不写进业务页面，而由 Chrome DevTools 在外部采集。

### 复习问题

1. FPS 低但 Scripting 低、Layout 高，下一步看什么？
    
2. 为什么必须统一已加载商品数？
    
3. 为什么开发模式的结果不能直接当成生产结论？
    

## 2. 请求层：分页、触底、请求锁、去重和重试

### 分页的原理

一次加载 1000 条，会同时承担数据处理、React 创建节点和图片调度的首屏成本。分页把成本分散到用户接近列表末尾的时刻。

分页主要降低首屏压力，不会自动解决用户长期下拉后的 DOM 累积。

当前接口是同源本地接口：`GET /api/products?page=1&limit=24`，实现位于 `src/app/api/products/route.ts`。

### IntersectionObserver

浏览器负责判断底部哨兵与视口的相交关系，再异步通知应用。相比每次 scroll 都计算距离，它减少了应用层高频计算。

但同一哨兵可能连续收到通知，所以回调必须具备幂等性和并发保护，不能假设“只回调一次”。

实现位置：`src/components/shop-page/feed/useIntersectionLoader.ts`。

### 请求锁与 React state

请求锁是并发控制，React state 是界面状态。

`loading.current` 用 ref，可以在 React 重渲染前立即挡住第二次回调；`isLoading` 用 state，负责加载文案、按钮和 observer 的 UI 状态。

只用 state 时，连续回调可能都读到旧的 `false`，从而并发请求同一页。

### Promise 去重

请求身份是 `page + limit`。相同请求正在执行时，in-flight Map 返回同一个 Promise；请求成功或失败后都在 `finally` 清除。

成功后清除，未来刷新才能重新请求；失败后清除，Retry 才不会继续复用失败 Promise。

请求锁保护正常流程，Promise 去重保护请求层的重复调用。

实现位置：`src/lib/products/products-client.ts`。

### 页码、失败和卸载

页码是“已成功提交到列表的游标”：请求 page=2 → 成功 → append → 游标变为 3。提前推进会让失败重试跳过缺失页。

卸载后 fetch 仍可能返回，旧组件不能再更新 state。`disconnect()` 停止未来观察，但已经排队的回调仍可能执行，所以还需要 `active` 标记使旧回调失效。

|   |   |
|---|---|
|保护|防止|
|`loading.current`|同一组件并发请求|
|`active`|卸载后排队事件继续触发|
|`mounted.current`|异步响应更新旧组件|

对应文件：`InfiniteProductFeed.tsx`、`useOptimizedProductPages.ts`、`useIntersectionLoader.ts`。

### 复习问题

1. 为什么请求锁适合用 ref？
    
2. 为什么只能在请求成功后推进页码？
    
3. `disconnect`、`active`、`mounted` 分别保护哪个时间点？
    

## 3. 图片层：占位、lazy 与 priority

### `aspect-ratio` 的原理

图片未加载时，浏览器可能不知道最终高度。若容器高度是 auto，图片到达后会把后续卡片推开，造成 CLS、瀑布流重排和滚动位置变化。

`aspect-ratio` 先给容器建立几何约束，图片到达后填入已有空间，因此主要解决布局稳定性。

当前实现：`src/components/common/ProductCard.tsx`；演示数据在 `src/lib/products/feed-data.ts` 中使用 `1:1`、`4:5`、`3:4`。

### `lazy` 与 `priority`

`priority` 表示关键图片应尽快调度，适合首屏主图；`loading="lazy"` 表示非可视图片可以延后加载，适合长 Feed。

如果 1000 张图片都 priority，首屏会同时承担过多请求、预加载和解码任务。

当前实验保留差异：`/shop`、`/shop/infinite` 使用 eager；`/shop/optimized`、`/shop/virtualized` 使用 lazy。

### 尺寸已知仍可能有 Next Image 警告

`width/height` 是资源固有尺寸提示，不等于最终 CSS 尺寸。若外层使用另一种 `aspect-ratio`，内部又使用 `w-full h-full`，固有比例与显示比例可能不一致。

所以要分开理解：宽高属性帮助预留空间；资源比例、容器比例和 CSS 尺寸一致，才有助于避免警告和变形。

### 占位不等于完整优化

占位解决跳动和重排，不直接减少下载总量、文件大小、解码时间、绘制时间、React 重渲染或 DOM 数量。

完整图片优化还要考虑 WebP/AVIF、压缩、响应式 `sizes`、缓存和加载优先级。

### 复习问题

1. `aspect-ratio` 减少的是下载成本还是布局成本？
    
2. 为什么不能给所有 Feed 图片设置 priority？
    
3. width/height 与 CSS 尺寸不一致会发生什么？
    

## 4. React 渲染层：稳定 key 和减少无效重渲染

### 稳定 key 的原理

React 通过 key 判断列表项身份，从而决定复用、移动还是新建节点。虚拟化重排和回收时，稳定 key 尤其重要。

当前演示数据由 12 个模板循环生成，`sourceId` 会重复，因此只能用唯一 Feed ID `product.id` 作为 key。

`product.id` 服务列表生命周期，`sourceId` 服务真实商品详情链接；两者分离是业务身份和渲染身份的分离。

### 减少无效重渲染

先用 React Profiler 找热点，再判断是否需要 `React.memo`。重点看追加一页时，页面外壳、筛选器和旧卡片是否被重新计算。

如果 props 不稳定，或者瓶颈其实在图片解码和 Layout，盲目 memo 只会增加复杂度。

合理边界是：页面外壳负责布局，Feed 状态负责数据，商卡负责展示，列表只追加新项。

对应文件：`MasonryColumns.tsx`、`ProductCard.tsx`、`FeedPageShell.tsx`。

### 复习问题

1. 为什么 `sourceId` 不能作为 key？
    
2. 如何用 Profiler 判断是否值得 memo？
    
3. key 稳定解决的是渲染身份，不是性能全部问题，为什么？
    

## 5. 长列表层：分页不等于虚拟化

分页控制“数据什么时候进入页面”；虚拟化控制“这些数据中有多少项同时拥有 DOM”。

因此普通分页仍会出现：`24 → 48 → 72 → ... → 1000` 张卡片全部留在 DOM。

### Masonic 的原理

Masonic 保留完整 `items` 数据，根据滚动位置计算当前挂载区间，并回收远离视口的节点；滚动容器的总高度仍需保持连续。

`itemHeightEstimate` 用于初始范围估计，真实尺寸出现后可重新测量；`overscanBy` 提前渲染视口外内容，太大增加 DOM，太小可能快速滚动白屏。

`itemKey` 保证回收和复用时节点仍对应正确商品；`useInfiniteLoader` 在接近已加载边界时触发下一页。

只有虚拟化没有分页，数据请求和图片元数据仍可能过重；只有分页没有虚拟化，DOM 仍会增长。两者分别控制数据进入速度和 DOM 存在数量。

对应文件：`src/components/shop-page/feed/VirtualizedProductFeed.tsx`。

### 复习问题

1. 为什么分页后还需要虚拟化？
    
2. overscan 太大或太小的代价是什么？
    
3. 为什么虚拟化不能长期依赖数组 index 作为 key？
    

## 6. 优化后如何公平复测

不要比较“基线 1000 条”和“虚拟化 24 条”。正确条件是：生产模式、相同 viewport、相同限速、相同滚动路径/速度/时长，以及相同已加载商品数。

如果直接和 `/shop` 比较，分页路由也应先加载到 1000 条。之后记录：

|   |   |
|---|---|
|指标|回答的问题|
|Feed DOM 数量|虚拟化是否真的回收节点|
|FPS|滚动是否连续|
|Long Task|主线程是否被阻塞|
|Scripting/Layout/Paint|哪类工作变重|
|Heap Snapshot|内存是否持续增长|
|Network|是否重复或加载过早|

结果要按瓶颈解释：DOM 降低但 FPS 不变，可能是 Paint 或图片；请求减少但 Layout 仍高，说明高度测量仍是问题；FPS 提升但内存不降，说明数据或图片缓存仍在保留。

## 一页式记忆

1. 先测量，把卡顿拆成请求、JS、布局、图片、DOM 和内存。
    
2. 分页降低首屏压力，observer 触底，ref 锁防并发，Promise 去重防重复调用。
    
3. `aspect-ratio` 防布局跳动，lazy 延后非首屏资源，priority 只给关键图片。
    
4. 稳定 key 保证节点身份，Profiler 先定位再决定 memo。
    
5. 分页控制数据进入，Masonic 控制同时存在的 DOM 数量。
    
6. 只有相同条件复测，才能把代码设计升级为性能结论。
    

### 面试表达

> 我会先用 DevTools 建立基线，确认瓶颈属于请求、主线程、布局、图片还是 DOM。然后按层优化：先分页和触底加载，再用请求锁、Promise 去重和失败重试保证数据流稳定；图片侧通过比例占位和懒加载降低布局与资源压力；最后用 Masonic 做窗口化渲染，控制长列表 DOM 数量。所有结论都在相同商品数和浏览器条件下复测。