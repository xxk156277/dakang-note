
### 生命周期

Webpack 的构建过程本质是一个**事件驱动的流水线**，通过一系列钩子函数串联起整个生命周期。整个流程可分为**4 大核心阶段**，每个阶段包含多个关键子步骤：

#### 1. 初始化阶段（Initialization）

从启动命令到创建 `Compiler` 实例，完成所有前置准备工作：
- 读取并合并 CLI 参数、配置文件（`webpack.config.js`）和默认配置
- 初始化 `Compiler` 编译器实例（全局唯一，贯穿整个构建过程）
- 注册所有配置的插件（调用插件的 `apply` 方法）
- 解析入口配置 `entry`，准备开始编译

#### 2. 编译阶段（Compilation）

核心编译过程，生成模块依赖图和初始 chunk：
- 创建 `Compilation` 实例（每次构建都会创建一个新实例）
- **模块解析（Resolve）**：从入口文件开始，递归解析所有 `import/require` 依赖
- **模块加载（Load）**：调用对应 loader 处理非 JavaScript 文件（如 CSS、图片、TS）
- **模块编译（Parse）**：将所有模块转换为 AST 抽象语法树
- **依赖分析（Dependency Analysis）**：遍历 AST，收集模块的所有依赖关系
- 生成**模块依赖图（Module Graph）**：记录所有模块及其依赖关系

#### 3. 优化阶段（Optimization）

对生成的模块和 chunk 进行各种优化处理，这是 Tree-Shaking 发生的核心阶段：
- 优化模块：标记并移除未使用的模块
- 优化 chunk：合并、拆分 chunk（如 splitChunks）
- **作用域提升（Scope Hoisting）**：`ModuleConcatenationPlugin` 将多个模块合并为一个函数作用域
- Tree-Shaking：标记并移除未使用的代码
- 代码压缩：移除空格、注释，混淆变量名

#### 4. 输出阶段（Emit）

将优化后的代码写入文件系统：

- 生成最终的 chunk 资源
- 根据 `output` 配置，将 chunk 写入指定目录
- 构建完成，触发 `done` 钩子


### 概念

#### Tapable：
一个基于发布订阅的事件流工具类，`Compiler` 和 `Compilation` 对象都继承于 `Tapable`
#### Compiler：
可以简单的理解为 Webpack 实例，它包含了当前 Webpack 中的所有配置信息，如 options， loaders, plugins 等信息，全局唯一，只在启动时完成初始化创建，随着生命周期逐一传递
#### Compilation
可以称为 编译实例。当监听到文件发生改变时，Webpack 会创建一个新的 Compilation 对象，开始一次新的编译。它包含了当前的输入资源，输出资源，变化的文件等，同时通过它提供的 api，可以监听每次编译过程中触发的事件钩子；

#### Compiler 和 Compilation
- `Compiler` 全局唯一，且从启动生存到结束；
- `Compilation`对应每次编译，每轮编译循环均会重新创建；


每个模块文件在通过Loader解析完成之后，会通过`acorn`库生成模块代码的AST语法树，通过语法树就可以分析这个模块是否还有依赖的模块，进而继续循环执行下一个模块的编译解析。
