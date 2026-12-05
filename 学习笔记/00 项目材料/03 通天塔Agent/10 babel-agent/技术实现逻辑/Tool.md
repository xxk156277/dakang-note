SSE数据包
```ts
type event = {
	context:JSON.justify(tool);
	ext_params:{};
	intention:string;
	session_id:string;
}



```

自定义工具
```ts
type tool = {
	tool_id:string;
	tool_name:string;
	tool_result:string(JSON);
	tool_type:mcp
}

```

## ToolHander
```ts
包括四个钩子
1. 创建 onCreate
2. 更新 onUpdata
3. 完成 onFinish
4. 停止 onAbort
   
sendMessage
	｜
pending
	｜
收到sse/ws数据
	｜
streaming - 接受数据 -> 数据处理
						｜ 
						｜— toolId相同 -> onUpdata
						｜- toolId不相同 -> onCreate
						｜- 没有{} -> 当作纯文本拼接
streaming - 结束 -> onFinish
streaming - 用户点停止 -> onAbort
streaming - 报错 -> error
   
```



### 生成页面大纲 - generate_guide
```ts

1. 楼层大纲
   ...list
	   楼层序号
	   楼层标签 - ai_floortitle、ai_product、ai_scroll、ai_b2c、ai_one_three等
	   楼层文案 - 标题 - 空字符串
	   楼层类型 - floortitle、product、feeds
	   楼层引导 - 楼层品类信息
2. 页面配置
	   品类
	   描述
	   风格
	   ...

```

### 生成整页面样式 - generate_native_page
```ts
1. 活动信息 - id、活动名称、开始时间、项目类型、渠道等
2. 基础页面信息 - 页面id、页面名称、开始时间等
3. 灰度页面信息
   ...list
	   活动ID、页面名称、快照、线上链接等
```

### 编辑楼层 - EditFloor


### 指令 - command

