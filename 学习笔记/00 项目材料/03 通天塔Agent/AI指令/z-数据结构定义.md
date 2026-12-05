### ConmandManager

#### 场景

```text
1. 场景名称
2. 场景标签
3. 场景描述
4. 子场景
	1. 子场景名称
	2. 子场景标签
	3. 子场景描述
	4. 指令集合
```

#### 指令：
```text
	1. 指令名称
	2. 指令适合的场景
	3. 执行实现函数：入参：自定义入参、Redux工具对象
	4. 指令参数声明
```

#### 指令参数声明
```
	1. 中文名称
	2. 描述
	3. 命令分类
	4. 命令参数定义
		1. 名称
		2. 类型
		3. 是否必传
		4. 描述？
	5. 返回类型
```


### 指令目录

commands下方，每个指令单出成一个文件夹，包含：
- execute // 执行实现函数 - 执行业务逻辑
	```js
	const aiBuild = async(payload,tools)=>{
		const currentEventHandlers = getEventHandlers()
		
		const res= await tools.dispatch({
			type:EDITOR.AI_BUILD,
			payload: {
				...currentEventHandlers,
				...payload
			}
		})
	}
	
	export default aiBuild
	```
- index // 注册指令
	- 调用「指令注册」，传入 name、场景、执行函数
- spec  //注册信息 - 一个对象，声明指令参数、分类、返回类型




### MessageCommand 如何定义

class内部变量
1. 指令来源
2. 指令方法（babel-biz-command）
3. 回调函数
4. redux工具（dispatch，useState:(dispatch,getState,subcribe )）
	1. store.getState()
	2. store.dispatch(action) - 派发action
	3. store.subscribe(fn) - 订阅状态变化
5. 是否支持严格校验
6. 指令校验实例

构造函数做什么：
1. 启动postMessage监听
2. window上挂在初始化完成标志
3. 处理缓存的指令

### postMessage收到协议是怎么样的

```js
{
	msgMethod: 'babel-biz-command', // 协议key
	msgHeader:{
		requestId, // 调用唯一id 格式：req_时间戳_随机7位数
		scene, // 调用场景
		subSence,// 调用场景
		timeout // 超时设置
	},
	msgPayload:{
		name, // 指令名称
		srgs // 指令参数
	}

}
```


### 初始化

1. 在入口html文件中，监听message
	- window上挂一个数组记录缓存的指令
	- 条件：messageCommand未初始化且msgMethod=‘babel-biz-command’

2. 在main.jsx中，引入指令注册函数

3. 场景注册：
	1. AI调用场景：
		1. AI助理场景
		2. AI原生场景
	2. 内部调用场景：
		1. 楼层编辑
		2. 系统控制和错误处理
		3. 页面配置
		4. 同步过滤
		5. 投放策略
		6. 楼层配置
		7. 外部拓展功能

4. 指令注册
	1. 每个指令执行注册函数

5. 在核心组件顶层，初始化MessageCommand实例
	- 包装一个高阶组件，支持搭建指令能力，创建监听器
	- 通过useDispatch、useStore 获取 dispatch、store
	- 通过useEffect监听inited字段
	- 注入全局dispatch、store，实例化MessageCommand
	- 消息名称：babel-biz-command


### MessageCommand 做什么
1. 校验消息合法性
2. 判断 msgMethod 是否是 babel-biz-command
3. 获取参数（id、name、args、scene、subscene）
4. 创建一个CommandTools，放入pendingCommandsMap
5. 调用 validate 和 Execute

pendingCommandsMap 记录哪个id的指令没有返回

### 校验
1. 指令系统是否初始化
2. 指令是否存在
3. 场景是否允许
4. 是否命中黑名单

