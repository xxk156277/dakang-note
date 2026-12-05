---
tags:
  - CSS
  - BFC
  - 布局
---

### 一、BFC 详细介绍

### 1. 什么是 BFC

BFC 全称：**Block Formatting Context，块级格式化上下文**。可以理解为浏览器开辟的一块**独立的渲染区域、隔离的布局环境**。在 BFC 内部，元素按照块级元素规则从上到下依次布局；**BFC 外部的元素不会影响内部布局，内部布局也不会影响外部**，实现布局隔离。

### 2. BFC 的四大作用

#### （1）解决高度塌陷（清除浮动）

父元素没有设置高度，子元素全部浮动后，父元素高度坍塌为 0。给父元素触发 BFC，父容器会计算内部所有浮动元素的高度，撑开自身高度。

#### （2）防止外边距垂直折叠（margin 塌陷）

同一个 BFC 下，块元素垂直方向的 margin 会发生折叠，取两者最大值。把其中一个元素放到新的 BFC 中，就能阻止 margin 合并。

#### （3）实现两栏自适应布局（经典场景）

左侧固定宽度浮动，右侧元素触发 BFC，右侧区域不会环绕浮动元素，自动占据剩余宽度。

#### （4）阻止元素被浮动元素覆盖

浮动元素会脱离文档流，普通块级元素会钻进浮动元素下方，触发 BFC 可以避开浮动区域。

### 3. BFC 的布局规则（原理）

1. BFC 内部块元素在垂直方向依次排列；
2. 垂直方向 margin 会发生折叠（仅在同一个 BFC 内）；
3. 每个元素左外边距与父容器左边界接触，浮动元素也遵循该规则；
4. BFC 不会与浮动元素重叠；
5. BFC 计算高度时，内部浮动元素也会参与高度计算（清除浮动核心原理）；
6. BFC 是独立隔离区域，内外布局互不干扰。

### 二、触发 BFC 的常用方式（高频考点）

1. **根元素 html**：根标签默认就是一个 BFC。
2. `float` 不为 `none`：设置 `left / right` 浮动即可触发。缺点：会脱离文档流，带来布局副作用，不推荐用来清浮动。
3. `overflow` 取值为 `hidden / auto / scroll`（最常用清浮动方案）：`overflow: hidden` 开发中最常用，简单高效，无明显副作用。
4. `display: inline-block`：行内块元素会生成 BFC；缺点：会产生默认空白间隙。
5. `display: table / table-cell / table-caption`：表格相关布局会触发 BFC。
6. `position` 为 `fixed / absolute`：固定定位、绝对定位元素会创建独立 BFC。
7. CSS3 新增：
   - `display: flow-root`（**推荐现代最优方案**，专门用来触发 BFC，无任何副作用，不会带来布局、滚动、间隙问题）
   - `contain: layout / paint / size`

### 三、三个经典场景代码示例

#### 场景 1：清除浮动，解决高度塌陷

```css
.father {
    /* 触发 BFC，撑开父元素高度 */
    overflow: hidden;
}
.son {
    float: left;
    width: 100px;
    height: 100px;
    background: red;
}
```

#### 场景 2：解决上下 margin 折叠

父容器触发 BFC 包裹其中一个子元素：

```css
.box-wrap {
    overflow: hidden;
}
.box1 {
    margin-bottom: 30px;
}
.box2 {
    margin-top: 20px;
}
```

#### 场景 3：两栏自适应布局

```css
.left {
    width: 200px;
    float: left;
    background: #666;
}
.right {
    /* 触发 BFC，自适应剩余宽度，不环绕左侧浮动 */
    overflow: hidden;
    background: #eee;
}
```

### 四、最佳实践总结

1. 传统清浮动：`overflow: hidden`，兼容性最好；
2. 现代最优：`display: flow-root`，专门用于创建 BFC，无副作用；
3. 尽量不要用 float、absolute/fixed 去单纯触发 BFC，会改变文档流，引发新布局问题。
