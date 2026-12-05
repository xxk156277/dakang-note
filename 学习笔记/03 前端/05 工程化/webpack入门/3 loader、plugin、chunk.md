### 目标
学完今天，你要能回答：
1. loader 是什么？解决什么问题？
2. loader 为什么是从右到左执行？
3. plugin 是什么？和 loader 有什么区别？
4. chunk 是什么？为什么会产生多个 chunk？
5. 动态 import() 为什么能实现代码分割？

今天你要形成一个核心判断：
```
处理某类文件内容：优先想到 loader
介入构建流程：优先想到 plugin
最终输出代码块：关注 chunk
```

### 面试问题

#### 1. loader 和 plugin 有什么区别？
参考回答：
loader 主要用于转换某一类文件内容，比如把 Sass 转 CSS、把 TS 转 JS、把图片转成资源模块。plugin 用于扩展 webpack 的构建流程，可以在构建生命周期的不同阶段执行逻辑，比如生成 HTML、清理 dist、提取 CSS、压缩资源、生成构建报告。`

#### 2. loader 为什么从右到左执行？
参考回答：
因为 loader 链类似函数组合，配置 use: ['style-loader', 'css-loader', 'sass-loader'] 实际执行类似 styleLoader(cssLoader(sassLoader(source)))。原始文件先经过最右侧 loader，再依次向左传递。`

#### 3. chunk、module、asset 的区别是什么？
参考回答：
module 是源码中的模块，比如一个 JS、CSS 或图片资源。chunk 是 webpack 根据依赖图、入口、动态导入、SplitChunks 等规则生成的模块集合。asset 是最终输出到 dist 目录的文件，比如 main.js、vendors.js、style.css。`

#### 4. 动态 import 为什么可以实现代码分割？
参考回答：
webpack 遇到动态 import() 时，会把它视为异步加载边界，将目标模块及其依赖单独拆成一个异步 chunk。应用启动时不会立即加载这个 chunk，只有代码运行到 import() 时才会请求它。`

### 学习笔记
#### loader是什么
一个文件转换器，接收文件内容，返回webpack能处理的JS模块代码
```
原始文件
↓
loader转换
↓
JS模块
↓
进入webpack 模块依赖图
```

#### loader的基本形态
```js
module.exports(source){
// 文件处理逻辑
......
// 输出
return 处理后的文件
}
```

#### loader链为什么从右到左执行？
```js
module:{
rules:[
{
test:/\.css$/,
use:['style-loader','css-loader']
}
]
}

// 执行顺序
css-loader -> style-loader

// 原因：loader像是函数组合
styleLoader(cssLoader(source))

原始 CSS
↓
css-loader：解析 CSS，处理 @import/url()，转成 JS 模块
↓
style-loader：把 CSS 注入到页面 style 标签
```

#### 常见的loader

|loader|职责|
|---|---|
|babel-loader|转换 JS/JSX|
|ts-loader|转换 TypeScript|
|css-loader|处理 CSS 依赖和模块化|
|style-loader|把 CSS 注入页面|
|sass-loader|Sass 转 CSS|
|postcss-loader|加 autoprefixer 等后处理|
|vue-loader|处理 Vue SFC|
|file-loader|老版本处理文件资源|
|url-loader|老版本处理 base64 内联资源|

#### Plugin是什么？
流程构建扩展器

Webpack在构建过程中会经历很多阶段，Plugin可以在这些阶段插入额外逻辑。
```text
初始化编译器（Compiler）
读取配置
开始编译
构建模块
优化模块
生成资源
输出文件
构建完成
```
比如说打包前清空dist，生成HTML文件、提取CSS文件、压缩资源、生成构建报告、上传source map、构建结果后发通知等。
#### Plugin和Loader的区别。
| 对比   | loader         | plugin                 |
| ---- | -------------- | ---------------------- |
| 本质   | 文件转换函数         | 构建流程扩展对象               |
| 作用对象 | 单个或一类文件        | 整个构建过程                 |
| 常见用途 | JS/TS/CSS/图片转换 | HTML 生成、资源优化、环境变量、构建分析 |
| 配置位置 | module.rules   | plugins                |
| 运行方式 | loader 链式执行    | 监听 webpack hooks       |

#### chunk是什么
Chunk是Webpack构建过程中生成的一组模块集合，最终通常会变成一个输出文件。
- Module：源码里面的一个模块
- Chunk：若干Module组成的代码块
- Asset：最终输出到dist的文件

#### 怎么会产生多个chunk？
1. 多入口 - 每个入口通常会产生对应chunk
2. 动态import - 加载通常会产生一个异步窗口
3. Split chunks抽取公共依赖 - 比如Lodash可能被多个模块所依赖，那么Lodash会被单独抽成一个chunk。

