

结论：Performance 面板不是“看哪块最长”，而是建立完整证据链：

```
用户现象
→ 定位时间区间
→ 判断耗时类别
→ 找到具体调用栈或 DOM
→ 提出单变量优化
→ 复测并验证真实收益
```

学完标准：面对“首屏慢、点击卡、滚动掉帧、React 重渲染”，你能定位到具体阶段、函数或组件，而不是只会说“减少重渲染”。

## 一、知识大纲

````
```mermaid
flowchart TB
    A["Performance 性能诊断"] --> B["浏览器机制"]
    A --> C["录制方法"]
    A --> D["火焰图"]
    A --> E["渲染流水线"]
    A --> F["交互性能"]
    A --> G["React Profiler"]
    A --> H["优化与验证"]

    B --> B1["主线程与任务"]
    B --> B2["帧与事件循环"]
    B --> B3["长任务"]

    C --> C1["固定环境"]
    C --> C2["页面加载录制"]
    C --> C3["交互录制"]

    D --> D1["Main 轨道"]
    D --> D2["Call Tree"]
    D --> D3["Bottom-up"]
    D --> D4["Event Log"]

    E --> E1["JavaScript"]
    E --> E2["Style"]
    E --> E3["Layout"]
    E --> E4["Paint"]
    E --> E5["Composite"]

    F --> F1["输入延迟"]
    F --> F2["事件处理"]
    F --> F3["下一帧呈现"]

    G --> G1["Render"]
    G --> G2["Commit"]
    G --> G3["重复渲染"]
```
````

---

## 二、先吃透底层机制

### 1. 主线程负责什么

浏览器主线程通常承担：

- 执行 JavaScript。
- 解析 HTML、CSS。
- 样式计算。
- 布局。
- 部分绘制工作。
- 处理用户输入。

JavaScript 长时间占用主线程时，浏览器即使收到了点击，也只能等当前任务结束后再处理。

超过 `50ms` 的任务会被视为长任务，Performance 面板会用红色标记突出超出的部分。[Chrome Performance 官方说明](https://developer.chrome.com/docs/devtools/performance/reference?hl=zh-CN)

但要注意：

> 长任务是线索，不是最终原因。最终原因可能是业务计算、React 渲染、第三方脚本、JSON 处理或频繁布局。

### 2. 渲染流水线

```
JavaScript
→ Style：计算元素匹配哪些 CSS
→ Layout：计算尺寸和位置
→ Paint：绘制文字、图片、阴影等
→ Composite：合成图层并显示
```

修改 `width`、`height`、`top` 等几何属性通常会触发布局；只改变可合成属性时，可能绕过 Layout 和 Paint。不同修改会走不同的像素流水线。[web.dev 渲染性能说明](https://web.dev/articles/rendering-performance)

---

## 三、正确录制 Performance

### 页面加载问题

1. 打开 Performance。
2. 设置需要的 CPU、网络节流。
3. 明确是否禁用缓存。
4. 使用“录制并重新加载”。
5. 页面稳定后停止。
6. 至少录制多次，避免把偶然波动当结论。

### 交互卡顿问题

1. 点击录制。
2. 只完成一次目标操作，例如打开面板。
3. 等待渲染稳定。
4. 停止录制。
5. 不要在一次记录中操作十几个功能，否则难以建立因果关系。

注意：

- 开发模式、扩展程序和 DevTools 本身可能引入额外开销。
- React `StrictMode` 在开发环境中的额外执行可能干扰观察。
- 本地节流只能用于可重复对比，不能替代线上真实用户数据。

---

## 四、Performance 面板怎么读

### 1. 时间轴

先看：

- 页面关键截图何时变化。
- LCP 标记在哪里。
- 用户点击发生在哪里。
- 卡顿区间从什么时候开始、什么时候结束。

不要一上来就在完整火焰图中寻找某个函数。

### 2. Network 轨道

用于判断：

- HTML、JS、CSS、图片什么时候开始和结束。
- 是否存在串行依赖。
- 资源是下载慢，还是很晚才被发现。
- 接口返回后，页面又等了多久才显示。

LCP 可拆成：

```
TTFB
+ LCP 资源加载延迟
+ LCP 资源加载耗时
+ 元素渲染延迟
```

Chrome 当前可以在 Performance 的 Insights 中查看这些阶段。[Chrome Performance Insights](https://developer.chrome.com/docs/devtools/performance-insights)

旧的独立 Performance Insights 面板已在 Chrome 132 起移除，应使用 Performance 面板里的 Insights 标签。[Chrome 官方说明](https://developer.chrome.com/blog/performance-insights?hl=en)

### 3. Main 轨道与火焰图

```
横轴：时间
纵轴：调用栈
上层函数调用下层函数
块越宽：持续时间越长
```

点击长任务后，使用：

- **Summary**：当前事件的基本信息。
- **Call Tree**：从入口向下看完整调用链。
- **Bottom-up**：按耗时聚合，寻找最昂贵的函数。
- **Event Log**：按发生顺序查看事件。

经验：

- 想知道“这次点击是怎么一路调用下来的”看 Call Tree。
- 想知道“到底哪个函数总体最耗时”看 Bottom-up。
- `Total Time` 包含子调用；`Self Time` 是函数自身消耗。

Chrome 官方建议选择长任务后，在 Bottom-up 中按 Activity 聚合查找主要贡献者。[长任务诊断说明](https://web.dev/articles/long-tasks-devtools)

---

## 五、四类典型故障

### 故障一：接口 400ms，内容 2.4s 才出现

诊断顺序：

```
接口结束时间
→ 数据处理函数
→ React render
→ React commit
→ Style / Layout
→ Paint
→ 截图真正变化
```

可能结论：

- 数据返回后进行了昂贵的排序或转换。
- 多个状态更新带来重复渲染。
- DOM 数量过大。
- 图片仍在等待解码和绘制。
- 业务代码延迟触发状态更新。

错误结论：

> 接口很快，所以剩下的时间一定是 React。

正确结论必须有火焰图、React Profiler或 User Timing 证据。

### 故障二：点击后 500ms 才打开弹窗

在 Interactions 轨道选中点击，拆成：

```
输入等待
→ 事件处理
→ 浏览器呈现下一帧
```

重点检查：

- 点击发生前，主线程是否已被其他长任务占用。
- 事件处理函数内部是否有同步计算。
- 状态更新后是否触发大范围 React 渲染。
- 是否发生大量 Style、Layout 或 Paint。

### 故障三：滚动卡顿

重点观察：

- 每帧是否反复执行 JavaScript。
- 是否有频繁 `Recalculate Style`、`Layout`。
- scroll 监听是否做了大量同步工作。
- 图片、阴影、模糊效果是否造成大面积 Paint。
- 长列表是否渲染了过多 DOM。

### 故障四：布局抖动

危险模式：

```
items.forEach((item) => {
  // 读取布局信息，可能迫使浏览器立即完成布局
  const width = item.offsetWidth;

  // 写入样式，使布局再次失效
  item.style.width = `${width + 1}px`;
});
```

更合理的思路是先批量读取，再批量写入：

```
// 第一阶段只读取布局
const widths = items.map((item) => item.offsetWidth);

// 第二阶段只修改样式
items.forEach((item, index) => {
  item.style.width = `${widths[index] + 1}px`;
});
```

---

## 六、React Profiler 怎么配合

Chrome Performance 回答：

> 浏览器时间花在了 JavaScript、Layout 还是 Paint？

React Profiler 回答：

> 哪个 React 组件发生了 render/commit，为什么更新，耗时多少？

重点看：

- 一次交互触发了多少次 commit。
- 哪些组件不应更新却更新了。
- 组件耗时来自自身还是子树。
- 优化后 `actualDuration` 是否下降。
- 非首屏状态更新是否带动首屏列表重复提交。

React `<Profiler>` 的主要数据：

- `phase`：首次挂载或更新。
- `actualDuration`：本次实际渲染耗时。
- `baseDuration`：缺少优化时整个子树的估算成本。
- `commitTime`：提交时间。

官方也提醒：Profiling 会增加开销，生产构建默认不启用，需要专门的 profiling 构建。[React Profiler 官方文档](https://react.dev/reference/react/Profiler)

示例：

```
import { Profiler } from "react";

function handleRender(
  id: string,
  phase: "mount" | "update" | "nested-update",
  actualDuration: number,
) {
  // 只用于性能诊断，不要无控制地上报每次渲染
  console.log({ id, phase, actualDuration });
}

export function ProductPage() {
  return (
    <Profiler id="ProductList" onRender={handleRender}>
      <ProductList />
    </Profiler>
  );
}
```

不要看到重复渲染就立刻添加 `memo`。先确认：

- 渲染是否真的昂贵。
- props 是否每次创建新引用。
- 状态是否放得过高。
- 组件是否订阅了过大的 Store 范围。
- 是否应该先拆分状态和渲染边界。

---

## 七、加入业务时间标记

浏览器不知道“楼层配置处理完成”“商品列表可交互”这些业务时刻，需要自己打点：

```
// 商品请求开始
performance.mark("product-request-start");

const products = await requestProducts();

// 商品请求完成
performance.mark("product-request-end");

// React 提交后，在合适的生命周期记录完成时间
performance.mark("product-list-ready");

performance.measure(
  "product-request",
  "product-request-start",
  "product-request-end",
);

performance.measure(
  "product-render-delay",
  "product-request-end",
  "product-list-ready",
);
```

这些记录会出现在 Performance 的 Timings 轨道中，帮助区分：

```
接口慢
还是
接口结束后的处理和渲染慢
```

---

## 八、从证据映射到优化

|证据|典型原因|优化方向|
|---|---|---|
|JS 长任务|同步计算、第三方脚本|拆任务、延后执行、Worker|
|React commit 多|状态过高、订阅范围大|状态下沉、组件边界|
|Layout 很多|读写交错、DOM 过多|批量读写、虚拟列表|
|Paint 很大|阴影、滤镜、大面积重绘|缩小绘制区域、简化效果|
|LCP 资源发现晚|JS 动态插入、依赖链过长|预加载、提前输出资源|
|LCP 资源结束后仍不展示|主线程阻塞、渲染延迟|减少长任务和渲染工作|
|点击输入延迟高|点击前主线程繁忙|延后非关键任务|
|处理时间高|事件函数或 React 更新慢|优化处理逻辑和组件树|

优化原则：

> 先减少不必要的工作，再优化必要工作的效率，最后才考虑缓存或更复杂的调度。

---

## 九、一次完整诊断的标准 SOP

```
1. 明确用户现象和指标
2. 固定设备、网络、账号、页面数据
3. 录制单一场景
4. 用截图/指标定位异常区间
5. 判断网络、脚本、渲染或 React 层
6. 用 Call Tree / Bottom-up 找具体责任点
7. 提出一个主要假设
8. 只修改一个变量
9. 相同环境重复录制
10. 对比指标、火焰图和功能正确性
11. 灰度观察线上分位数
```

---

## 十、面试标准答案

> 我定位前端性能问题时，不会直接从代码优化开始，而是先明确用户现象和指标口径，并固定设备、网络、账号和数据环境。
> 
> 对加载问题，我先用 Network 和 LCP breakdown 判断瓶颈在 TTFB、资源发现、资源下载还是渲染延迟；对交互问题，我会在 Performance 的 Interactions 和 Main 轨道中对齐输入、事件处理和下一帧呈现。
> 
> 如果发现长任务，我会通过 Call Tree 查看调用链，再通过 Bottom-up 找到 Self Time 或总耗时最高的函数。如果主要时间在 React 更新，就使用 React Profiler 检查 commit 次数、组件耗时和无关重渲染；如果主要在 Layout 或 Paint，则检查布局读写、DOM 规模和重绘区域。
> 
> 找到证据后只做单变量修改，在相同条件下重复采样，对比指标和火焰图，最后通过灰度和线上分位数确认收益，避免把一次本地测试当成优化结论。

## 训练验收

你应该能独立回答：

1. 长任务为什么会影响交互？
2. Call Tree 和 Bottom-up 分别解决什么问题？
3. 接口返回后页面仍然不展示，如何继续定位？
4. React render、commit 和浏览器 paint 有什么区别？
5. 如何证明优化收益来自你的改动，而不是缓存或网络波动？