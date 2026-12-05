libuv 是一个跨平台支持库，最初为 Node.js 开发。

它的核心设计建立在 **事件驱动（Event-driven）+ 异步 I/O（Asynchronous I/O）** 模型之上。

libuv 不只是简单地对 Linux、macOS、Windows 不同的 I/O 多路复用机制进行封装，它还提供：

- Event Loop
- TCP / UDP
- Stream
- 文件系统 I/O
- 线程与线程池
- 进程
- DNS
- Timer
- Signal
- IPC

因此可以粗略理解为：

```
Node.js
   │
   ├── V8
   │     └── 执行 JavaScript
   │
   └── libuv
         ├── Event Loop
         ├── Network I/O
         ├── File I/O
         ├── Thread Pool
         ├── Process
         └── IPC
```

## 一、Handle 与 Request

libuv 配合 Event Loop 提供了两个非常核心的抽象：

```
Handle
Request
```

### Handle

Handle 一般表示一个**生命周期较长的对象**，它在处于 active 状态的时候，可以持续执行某种操作。

例如一个 TCP Server：

```
TCP Server Handle
       │
       ├── 等待连接
       │
       ├── Connection 1
       ├── Connection 2
       └── Connection 3
```

每当有新连接进来，相应 callback 就会被执行。

另一个例子是 Prepare Handle：

```
Event Loop
   ↓
Iteration 1 → callback
Iteration 2 → callback
Iteration 3 → callback
```

只要它处于 active 状态，每一轮 Event Loop 都可能执行对应 callback。

所以可以把 **Handle 理解成长期存在并持续监听某种事件的对象。**

---

### Request

Request 一般代表 **一次性的、生命周期较短的操作。**

例如：

```
write request
DNS request
filesystem request
```

有些 Request 依赖 Handle。例如：

```
TCP Handle
    ↓
Write Request
```

表示向 TCP 连接写入一段数据。

但有些 Request 可以独立存在，例如：

```
getaddrinfo()
```

DNS 查询并不一定需要绑定一个 Handle。

因此简单记：

```
Handle
≈ 长生命周期对象

Request
≈ 一次异步操作
```

---

# 二、I/O Loop

I/O Loop，也就是通常说的 **Event Loop**，是整个 libuv 最核心的部分。

一个 Event Loop 通常绑定一个线程，也就是说：

```
Thread
   │
Event Loop
```

你可以创建多个 Event Loop，但一般：

```
Thread 1 → Event Loop 1

Thread 2 → Event Loop 2
```

不同 Event Loop 应该运行在不同线程，而且要特别注意：**libuv 的 Event Loop 以及大部分 Handle API 默认并不是线程安全的。**

---

## 网络 I/O 是怎么运行的？

libuv 使用经典的 **单线程 + 非阻塞 I/O** 模型。

例如 TCP Socket：

```
JavaScript
     ↓
   libuv
     ↓
non-blocking socket
     ↓
Operating System
```

libuv 根据操作系统选择最适合的 I/O polling 机制。例如：

```
Linux
  ↓
epoll

macOS / BSD
  ↓
kqueue

Windows
  ↓
IOCP
```

也就是说 Node.js 并不是：

```
一个连接
↓
创建一个线程
```

而更接近：

```
            Event Loop
                │
      ┌─────────┼─────────┐
      ↓         ↓         ↓
 Socket A   Socket B   Socket C
      │         │         │
      └──────── OS ───────┘
                │
             Ready
                ↓
            Callback
```

Event Loop 会等待操作系统告诉它：

```
这个 socket 可以读了

这个 socket 可以写了

这个连接断开了
```

然后执行对应 callback。

---

# 三、Event Loop 一轮到底发生什么？

理解这一部分，对学习 Node.js Event Loop 特别重要。

可以简化成：

```
┌──────────────────────────────┐
│                              │
↓                              │
更新当前时间                    │
↓                              │
执行到期 Timer                  │
↓                              │
Pending Callbacks              │
↓                              │
Idle                           │
↓                              │
Prepare                        │
↓                              │
计算 Poll 等待时间              │
↓                              │
Poll I/O                       │
↓                              │
Check                          │
↓                              │
Close Callbacks                │
↓                              │
更新时间                        │
↓                              │
Timer                          │
└──────── 下一轮 ──────────────┘
```

### 1. 更新时间

Event Loop 首先维护一个：

```
now
```

也就是它内部认为的“当前时间”。

---

### 2. 执行到期 Timer

如果 Timer 到期：

```
setTimeout
setInterval
```

类似的 Timer callback 会进入执行阶段。

需要注意，Timer 的含义不是：

> 时间一到马上执行。

而更准确是：

> 达到指定时间以后，在 Event Loop 有机会执行 Timer 时执行。

---

### 3. 判断 Event Loop 是否仍然存活

如果存在：

```
active handle
active request
closing handle
```

Event Loop 就认为自己仍然：

```
alive
```

继续运行，否则 Event Loop 可以退出。

这也是为什么：

```
console.log('hello')
```

执行完之后 Node 会自动退出。但：

```
server.listen(3000)
```

不会退出，因为 Server Handle 仍然处于 active 状态。

---

### 4. Pending Callbacks

部分上一轮没有立即执行的 I/O callback，会在这里执行。

---

### 5. Idle

执行 active 的 Idle Handle callback。

这里的 `idle` 名字有点容易误解，它并不是：

```
CPU 闲下来才执行
```

active 的 Idle Handle 实际上每轮 Event Loop 都会执行。

---

### 6. Prepare

Prepare callback 会在 **进入 I/O Poll 之前** 执行。

所以：

```
Prepare
   ↓
I/O Poll
```

---

# 四、计算 Poll Timeout

在进入 I/O Poll 之前，Event Loop 要决定：

> 我应该在这里等多久？

例如：

```
Timer：
100ms 后执行
```

那么 Event Loop 就不能：

```
等 10 秒
```

否则 Timer 就错过了。

所以 libuv 会根据：

- Timer
- Active Handle
- Pending Close
- Idle Handle
- Loop 是否准备停止

计算：

```
poll timeout
```

如果没有事情需要立即执行，并且也没有 Timer，可能会一直等待新的 I/O 事件。

---

# 五、Poll：Event Loop 的核心

然后 Event Loop 进入：

```
Poll
```

这个阶段可以理解为：

> 等待操作系统告诉我有没有 I/O 完成。

例如：

```
TCP Socket
     │
     │ 等数据
     ↓

OS
     │
数据到达
     ↓

epoll / kqueue / IOCP
     ↓

Event Loop
     ↓

Callback
```

因此 Event Loop 并不是一直：

```
while(true) {
    检查所有 socket
}
```

而是主要依赖操作系统的高效 I/O 通知机制。

---

# 六、Check

Poll 之后：

```
Check Handle
```

会被执行。

可以把它和 Prepare 看成一对：

```
Prepare
   ↓
 Poll
   ↓
Check
```

如果你学习 Node.js：

```
setImmediate()
```

理解 Check phase 会非常重要。

---

# 七、Close Callback

如果某个 Handle：

```
uv_close()
```

那么它对应的 Close Callback 会在这个阶段执行。

例如可以粗略理解成：

```
Socket
   ↓
close()
   ↓
等待关闭
   ↓
Close Callback
```

---

# 八、再次更新 Timer

Event Loop 会再次更新时间，并检查 Timer。

然后：

```
下一轮 Event Loop
```

继续运行，整个系统不断循环。

---

# 九、最重要的一句话：网络 I/O 与线程池

这是这篇文章最值得 Node.js 开发者记住的地方：

**libuv 会利用线程池实现部分异步文件 I/O，但网络 I/O 通常由 Event Loop 所在的线程配合操作系统异步机制处理。**

千万不要形成这种错误理解：

```
Node 异步
=
所有异步操作扔进线程池
```

这是错的。

正确模型是：

```
                Node.js
                   │
               Event Loop
              /          \
             /            \
      Network I/O       File / DNS 等
           │                  │
           ↓                  ↓
   OS 异步 I/O机制       libuv Thread Pool
           │                  │
           └──────┬───────────┘
                  ↓
               Callback
```

---

# 十、File I/O 为什么需要线程池？

网络 I/O：

```
Linux → epoll
macOS → kqueue
Windows → IOCP
```

操作系统本身提供了很成熟的机制。

但是传统跨平台文件系统 API 没有完全统一且适合 libuv 使用的异步模型。

因此 libuv 的策略是：

```
异步 fs.readFile()
       ↓
libuv
       ↓
Thread Pool
       ↓
线程执行阻塞文件读取
       ↓
读取完成
       ↓
Event Loop
       ↓
callback
```

注意，对于执行这个文件操作的 Worker Thread 来说，它进行的操作仍然可能是**阻塞操作**，只是阻塞的不是：

```
Main Event Loop
```

而是：

```
Worker Thread
```

这就是非常经典的：**用线程池包装阻塞 API，向上提供异步接口。**

---

# 十一、哪些东西会使用 libuv Thread Pool？

官方设计文档列出的主要类别包括：

```
libuv Global Thread Pool
│
├── File System
│
├── DNS
│   ├── getaddrinfo
│   └── getnameinfo
│
└── uv_queue_work()
```

Node.js 在此基础上还会让一些能力使用 Worker Pool。

因此你写：

```
fs.readFile(...)
```

看到的是：

```
JavaScript Async API
```

但下面可能是：

```
Worker Thread
↓
Blocking File API
```

---

# 十二、最终建立这张 Node.js 心智模型

读完这一篇，你真正应该记住的不是 libuv 的 C API，而是：

```
                     Node.js Process
                           │
                     Main Thread
                           │
                           V8
                           │
                      JavaScript
                           │
                      Event Loop
                           │
                         libuv
              ┌────────────┴────────────┐
              │                         │
         Network I/O               Worker Pool
              │                         │
       epoll / kqueue /           ┌─────┼─────┐
          IOCP                    │     │     │
              │                  T1    T2    T3
              │                   │     │     │
              │                  FS    DNS   Work
              │
        Operating System
```

因此：

> **Node.js 的 JavaScript 默认是单线程执行，但 Node.js 整个 Runtime 并不是单线程。**

所谓：

```
Node.js 是单线程
```

主要指：

```
JavaScript
    ↓
Main Thread
    ↓
Event Loop
```

而 Node.js 背后还有：

```
OS asynchronous I/O

libuv Thread Pool

worker_threads

child_process
```

这些完全不同的并发机制。
