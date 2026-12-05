---
tags:
  - CSS
  - Flex
  - 布局
---

### 一、Flex 布局简介

Flex 全称：**Flexible Box 弹性盒子布局**，CSS3 推出的一维布局方案，用来高效实现元素水平、垂直居中、自适应等分、多列等高、弹性伸缩等布局，替代传统浮动+定位布局，解决浮动高度塌陷、垂直居中难、自适应布局繁琐等问题。

只要给父元素设置 `display: flex`，父容器就变成**弹性容器（flex container）**，直接子元素自动成为**弹性项目（flex item）**。

> 注意：仅直接子元素生效，后代元素不参与 flex 布局；flex 容器内的弹性项默认横向排列。

### 布局两根轴

1. **主轴（main axis）**：默认水平从左 → 右，元素沿着主轴排列
2. **侧轴/交叉轴（cross axis）**：默认垂直从上 → 下

### 二、父容器属性（6 个核心属性）

#### 1. flex-direction

：设置主轴方向

```css
flex-direction: row;            /* 默认：水平从左到右 */
flex-direction: row-reverse;    /* 水平从右到左 */
flex-direction: column;         /* 垂直从上到下（主轴纵向） */
flex-direction: column-reverse; /* 垂直从下到上 */
```

#### 2. flex-wrap

：是否换行

默认 `nowrap` 不换行，所有子元素会被压缩挤在一行。

```css
flex-wrap: nowrap;       /* 默认：不换行，压缩子元素宽度 */
flex-wrap: wrap;         /* 自动换行，超出主轴自动换下一行 */
flex-wrap: wrap-reverse; /* 换行并且颠倒行顺序 */
```

#### 3. flex-flow

：复合简写

`flex-direction` + `flex-wrap` 的简写。

```css
flex-flow: row wrap;
```

#### 4. justify-content

：主轴对齐方式（最常用）

```css
justify-content: flex-start;    /* 默认：左对齐 */
justify-content: flex-end;      /* 右对齐 */
justify-content: center;        /* 主轴居中 */
justify-content: space-between; /* 两端对齐，子元素间距自动平分 */
justify-content: space-around;  /* 每个元素左右两侧间距相等 */
justify-content: space-evenly;  /* 所有间隙完全相等 */
```

#### 5. align-items

：单行侧轴对齐（垂直方向）

```css
align-items: stretch;    /* 默认：子元素拉伸铺满父容器高度 */
align-items: flex-start; /* 顶部对齐 */
align-items: flex-end;   /* 底部对齐 */
align-items: center;     /* 垂直居中 */
align-items: baseline;   /* 文字基线对齐 */
```

#### 6. align-content

：多行侧轴对齐

只有设置了 `flex-wrap: wrap` 产生多行时才生效，用来控制多行整体在侧轴的排布。

取值同 `justify-content`：`stretch`、`center`、`flex-start`、`flex-end`、`space-between`、`space-around`。

### 三、子元素（flex-item）常用属性

#### 1. flex-grow

：弹性放大比例

默认值 `0`：有剩余空间也不放大。多个子元素设置数值，按照数值比例瓜分父容器剩余宽度。

例：A:1 B:2，剩余空间分为 3 份，A 占 1 份，B 占 2 份。

#### 2. flex-shrink

：弹性缩小比例

默认值 `1`：空间不足时元素会等比例压缩。设置为 `0`：空间不够也不压缩，保持自身宽度。

#### 3. flex-basis

：元素基准宽度

默认 `auto`，元素原本宽度；优先级高于 `width`。可以设置固定宽度 `flex-basis: 200px`。

#### 4. flex 复合简写（高频考点）

```css
/* 三个参数：grow shrink basis */
flex: 1;    /* 简写等价于 flex: 1 1 0%; 等分布局最常用 */
flex: none; /* 等价于 flex: 0 0 auto; 不放大不缩小，固定自身尺寸 */
flex: auto; /* 等价于 flex: 1 1 auto */
```

#### 5. align-self

：单个子元素独立侧轴对齐

覆盖父元素 `align-items`，单独控制某一个项目垂直位置：

`center / flex-start / flex-end / stretch`

#### 6. order：排列顺序

默认 `0`，数值越小越靠前，可以设置正负整数，用来改变元素展示顺序，不修改 DOM 结构。

### 四、经典高频布局场景

#### 1. 水平垂直居中

```css
.parent {
    display: flex;
    justify-content: center;
    align-items: center;
}
```

#### 2. 三栏等分布局

```css
.item {
    flex: 1;
}
```

#### 3. 左侧固定，右侧自适应

```css
.left {
    width: 200px;
}
.right {
    flex: 1;
}
```

#### 4. 子元素不压缩

```css
.item {
    flex-shrink: 0;
}
```

### 五、Flex 常见特性与注意点

1. 弹性项的 `float`、`clear`、`vertical-align` 全部失效；
2. 行内元素设置 `display:flex` 会变成块级弹性容器；
3. 当 `flex-wrap: nowrap` 时，子元素最小宽度受内容影响，需要设置 `min-width: 0` 才能正常压缩；
4. 推荐优先使用 `flex` 简写，可读性高。

### 六、1 分钟面试精简口述版

Flex 是 CSS3 一维弹性布局，父元素设置 `display:flex` 变为弹性容器，直接子元素成为弹性项。通过 `flex-direction` 控制主轴方向，`justify-content` 控制主轴对齐，`align-items` 控制单行垂直对齐，`flex-wrap` 实现自动换行。子元素通过 `flex-grow` 瓜分剩余空间、`flex-shrink` 控制空间不足是否压缩，`flex:1` 可以快速实现等分布局。借助 flex 可以轻松实现水平垂直居中、自适应两栏、多栏等分等布局，比传统浮动布局更简洁，不存在高度塌陷问题。
