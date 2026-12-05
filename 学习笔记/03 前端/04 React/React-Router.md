核心解决的问题就是**单页应用里，URL 变了页面不刷新，但视图跟着变**。"

**基本原理：**

"它底层依赖的是 HTML5 的 History API——`pushState` 和 `replaceState`，这两个方法能改浏览器地址栏的 URL 但不发起请求。React Router 在这个上面包了一层，监听到 URL 变化之后，用 React Context 做顶层分发路由信息，组件树里匹配到的 `<Route>` 就渲染对应内容，没匹配到的就不渲染，整个过程不走服务端。"



- hash、history 原理
- 动态路由、懒加载
- 核心 hooks 原理



## 浏览器提供两个原生API

### hash
url中，#就是hash值，改变hash值浏览器是不会刷新页面的

通过 `window.location.hash` 改变 `hash`值，监听浏览器事件`hashchange`获取`hash`值来决定页面变化

### 缺点
1. 记不住锚点
2. hash传参基于url，如果要传递复杂参数会有体积限制

## history

浏览器有了history对象，提供了pushState 和 replaceState 对象，可以做到改变url而不刷新页面

### pushState 和 replaceState 三个参数

state：需要保存的数据，这个数据在触发popstate事件时，可以在event.state里获取
title：标题，基本没用，一般传 null
url：设定新的历史记录的 url。**新的 url 与当前 url 的 origin 必须是一樣的，否则会抛出错误**。url可以是绝对路径，也可以是相对路径。

>例如：
>当前url是 https://www.baidu.com/a/
>执行history.pushState(null, null, './qq/')，则变成 https://www.baidu.com/a/qq/
>执行history.pushState(null, null, '/qq/')，则变成 https://www.baidu.com/qq/


```js
window.history.pushState(state, title, url)

window.history.replaceState(state, title, url)
// 与 pushState 基本相同，但她是修改当前历史记录，而 pushState 是创建新的历史记录

window.history.back() // 后退
window.history.forward() // 前进

// 前进一步，-2为后退两步，
// window.history.length 可以查看当前历史堆栈中页面的数量
window.history.go(1) 


```

### popstate 事件

调用 `history.pushState()` 或者 `history.replaceState()` 不会触发 `popstate` 事件。`popstate` 事件只会在浏览器某些行为下触发，比如点击后退按钮（或者在 JavaScript 中调用 `history.back()，history.go()` 方法）。即，在同一文档的两个历史记录条目之间导航会触发该事件。


```js
window.addEventListener("popstate", function() {
    // 监听浏览器前进后退事件，pushState 与 replaceState 方法不会触发
});
```