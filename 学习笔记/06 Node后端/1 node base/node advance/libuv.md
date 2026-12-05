## libuv：Node.js 使用的原生库

帮助 Node.js 在不同操作系统上处理异步操作

事件循环（event loop）
工作线程池（worker thread pool）
定时器（timers）
异步 I/O 操作

### v8 并不提供：

文件系统（fs）操作
网络套接字（socket）处理
定时器
面向 Node.js API 的通用事件循环

### Node.js 需要别的东西？？？

Node.js 需要一个额外的层，来协调这些运行时特性

事件循环 -> 
完成 I/O 操作
定时器 -> 判断是否有定时器已进入就绪（ready）状态
待处理的回调（pending callbacks）
套接字活动（socket activity）

线程池
libuv 提供了一个共享的工作线程池

这个线程池只被那些无法被高效处理的操作用到：

许多文件系统操作
加密（cryptographic）操作
压缩（compression）相关的工作

定时器 ->
libuv 帮助 Node.js 跟踪这些定时器，并且重要的是——判断定时器何时才具备执行条件
定时器 -> 延时 5 秒 -> 并不意味着 JS 会在主线程上睡眠
运行时会记录这个定时器，并继续处理其他任务
