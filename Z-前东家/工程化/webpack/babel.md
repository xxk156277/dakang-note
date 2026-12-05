---
aliases:
  - webpack-babel
tags:
  - webpack
  - 前端工程化
date: 2025-08-05
---
**
### babel简单介绍
用于js的兼容性处理
下载babel-loader，需要在`webpack.config.js` 中进行配置
```
module:{
	rules:[
		{
			test: /\.(js|jsx)?$/,
			use: ['babel-loader'],
			include: path.resolve('src/client'),
			exclude: /node_modules/
		},
	]
}
```
babel配置一般是文件中的 `babel.config.js` 或者`.babelrc` 
```
module.exports = {
	preset:[
		env:[
			...
		]
	]
}
```

### presets babel预设
babel本身内容不多，需要添加很多插件来完成对js的兼容
1. @babel/preset-env：智能预设
2.  @babel/preset-react：兼容jsx
3.  @babel/preset-typescript：兼容ts
还有其他api，比如按需加载