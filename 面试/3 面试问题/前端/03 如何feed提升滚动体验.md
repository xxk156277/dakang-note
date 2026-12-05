
1. **虚拟列表(window 化)**：只渲染视口 + overscan 的 10~20 项，DOM 节点复用，总节点数恒定。滚动用 `scrollTop / 单项高度` 直接算索引，避免 `getBoundingClientRect` 造成强制同步布局。
2. **高度可预测**：优先固定/等宽高比占位，避免滚动中回填高度导致跳动。必须动态测高时，先给估算高度，测量后用 transform 补偿，并开 `overflow-anchor` / 手动 `scrollBy` 保持锚点。
3. **减少重排**：
    - 容器加 `contain: strict` / `content-layout-paint`
    - 列表项用 `content-visibility: auto` + `contain-intrinsic-size`
    - 只动 `transform` / `opacity`，不动 `top` / `height`
    - 滚动期禁用 `backdrop-filter`、大阴影、`box-shadow` 动画
4. **事件与主线程**：滚动监听用 `{ passive: true }`，回调内只记录状态，真正计算放 `rAF`；批量读写 DOM，避免 layout thrashing。
5. **加载时机**：底部 `IntersectionObserver` 哨兵提前 1~2 屏预取；用 `requestIdleCallback` 做低优先级解析。快速滚动时 abort 过期请求（`AbortController`），只保留最新一批，防止乱序和内存膨胀。
6. **图片/媒体**：`loading="lazy"` + `decoding="async"`，预留宽高比防抖动；大图用 `srcset`，长列表不要预加载全部封面。
7. **滚动性能细节**：避免嵌套滚动容器；`will-change: transform` 只加在正在滚动的元素上，用完移除；粘性头部少用 `position: sticky` 大范围重绘；移动端关闭 `-webkit-overflow-scrolling` 相关 hack。
8. **内存与数据**：维护窗口数组，超出范围的数据项释放引用；图片用 `URL.revokeObjectURL`；上限兜底（如 5000 条后改为分页/跳转）。
9. **体验兜底**：骨架屏与稳定占位避免 CLS；到底显示"没有更多"；加载失败可重试；滚动位置在返回时恢复（`sessionStorage` + `scrollRestoration`）。
10. **可观测**：打点长任务（>50ms）、滚动 FPS、每批耗时，用 Chrome Performance / React DevTools Profiler 定位瓶颈，别凭感觉优化。