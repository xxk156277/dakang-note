Nodejs 事件循环中的消息队列共有 **8** 个，若引用之前宏队列、微队列的说法，具体可划分为：

- 宏队列，优先级如下
    1. timers (重要)：**计时器队列**，负责处理  `setTimeout`  和  `setInterval`  定义的回调函数
    2. pending： 调用上一次事件循环没在 `poll` 阶段立刻执行，而延迟的  I/O  回调函数
    3. poll (重要)：**轮询队列**，该阶段会处理除  `timers`  和  `check`  队列外的绝大多数 I/O 回调任务，如文件读取、监听用户请求等
    4. check (重要)：**检查队列**，负责处理  `setImmediate`  定义的回调函数
    5. close：执行所有注册  `close`  事件的回调函数
- 微队列
    1. nextTick
    2. Promise

在事件循环中，每次打算进入下个阶段之前，必须要先依次反复清空 `nextTick` 和 `promise` 队列，直到两个队列完全没有即将要到来的任务的时候再进入下个阶段。

我们可以通过 `process.nextTick()` 将回调函数加入 `nextTick` 队列，和通过 `Promise.resolve().then()` 将回调函数加入 `Promise` 队列，且 `nextTick` 队列的优先级还要**高于** `Promise` 队列，所以 `process.nextTick` 是 nodejs 中执行**最快**的异步操作。

![[Pasted image 20260605114250.png]]

`Poll`  阶段，如果执行到这里，`poll`  队列为空并且  `timers`、`check`  队列也为空，就一直阻塞在这里等待  `IO`，直到  `timers`、`check`  队列有回调再继续  `loop`

#### Node.js 事件循环的发起点有 4 个：

- `Node.js`  启动后；
- `setTimeout`  回调函数；
- `setInterval`  回调函数；
- 也可能是一次  `I/O`  后的回调函数。

#### 无限循环有没有终点

当执行栈为空、所有微任务清空、timer 队列空、poll 队列也空时，Node.js 主线程不会空转，不会死循环，也不会消耗 CPU，而是：**主线程会阻塞休眠，等待内核通知**

#### Node.js 是单线程的还是多线程的？

`主线程是单线程执行的`，但是 Node.js `存在多线程执行`，多线程包括  `setTimeout 和异步 I/O 事件`。