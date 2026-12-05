
# SSE - createSSE
1. fetchEventSource 使用POST请求SEE结果，带Cookie
2. abortController 停止流式传播控制器

```ts
	
1. 定义停止器
2. 设置当前 ContentId
3. 设置透传参数（业务逻辑）
4. 发起请求 - fetchEventSource
   收到event
	   ｜
	   ｜— event === 'Start' —> 忽略，是连接测试
	   ｜
	   ｜— 解析JSON，记录当前content_id、extParams
				｜
				｜— content是字符串且包括"{}"的格式，当作Tool进行处理
				｜
				｜— 否则作为纯文本处理

5. 返回 停止方法、错误发送方法

```

# webSocket - createSocket

```ts
1. 创建socket实例
   
2. socket.on 监听 connect 回调函数发送prompt
   
3. 设置当前 ContentId，设置透传参数（业务逻辑）
   
4. socket.on 监听 response 对data进行处理
   
   收到event
   ｜
   ｜— event === 'Start' —> 忽略，是连接测试
   ｜
   ｜— 解析JSON，记录当前content_id、extParams
			｜
			｜— content是字符串且包括"{}"的格式，当作Tool进行处理
			｜
			｜— 否则作为纯文本处理
   
5. socket.on 监听 disconnect 回调close
   
6. socket.oi.on error 

7. 返回 停止方法、错误发送方法
   

```