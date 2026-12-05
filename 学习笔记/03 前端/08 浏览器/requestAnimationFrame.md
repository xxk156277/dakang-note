https://juejin.cn/post/7167335700424196127

#### 1. 作用

请求浏览器在**下一次重绘之前**执行回调函数，自动对齐屏幕刷新率（一般 60Hz，间隔 ≈16.7ms），是 JS 动画标准 API。

#### 2. 核心特点

1. **自动对齐帧率**：不会出现 setTimeout 时间不准、跳帧问题；
2. **页面隐藏时自动暂停**：切后台、标签页休眠时停止执行，省电；
3. 依然运行在**主线程**，主线程阻塞依旧会掉帧；
4. 返回唯一 ID，可通过 `cancelAnimationFrame()` 终止动画，防止内存泄漏。

#### 3. 简单示例

```js
let id;
function animate() {
	// 更新元素样式
	box.style.transform = `translateX(${x++}px)`;
	id = requestAnimationFrame(animate);
}
// 启动
id = requestAnimationFrame(animate);
// 销毁动画（必做，防止内存泄漏）
cancelAnimationFrame(id);
```

#### rAF 为什么也要手动取消？

动画递归调用会持续持有回调，页面组件销毁时不取消会造成闭包内存泄漏、后台持续占用 CPU。 

#### `setTimeout` 为什么不如 `rAF` 适合做动画？ 

setTimeout 是宏任务，受事件队列阻塞影响，时间存在偏差，无法对齐屏幕刷新；rAF 由浏览器渲染机制调度，严格贴合 60 帧刷新时机，页面切后台自动暂停。