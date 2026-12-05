什么是事件：

1. 用户注册
2. 发送邮件
3. 写入日志
4. 通知其他服务

发布订阅

```
emit one event -> listeners listen this event, do something

1 .on() -> register one listener
2 .once() -> register one listener that runs only one time
3 .emit() -> triggers an event and sends to the listeners
```


```js
import EventEmitter from "node:events"

const appEvent = new EventEmitter()

appEvents.on("user:registered", (user: UserRegisterPayload) => {
	console.log(`email listener: welcome email sent to this user ${user.email}`);
});
appEvents.on("user:registered", (user: UserRegisterPayload) => {
	console.log(`log listener: user ${user.id} and email is ${user.email}`);
});

const user = {
	id: 1,
	email: "sangam@gmail.com",
};

appEvents.emit("user:registered", user);
// email listener: welcome email sent to this user sangam@gmail.com
// log listener: user 1 and email is sangam@gmail.com

```
