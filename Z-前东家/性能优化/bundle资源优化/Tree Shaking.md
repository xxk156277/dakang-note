### 介绍

通过在`编译时根据ast静态分析死区代码`，删除项目中未引用的代码，进一步减小了打包后的代码体积，降低了首屏的加载时间。

### 应用

Tree Shaking生效的条件：  

1. **使用 ES6 模块语法**：Tree Shaking只能用于ES6的模块语法，包括 import 和 export。因为这种静态的模块结构可以在编译阶段确定哪些模块会被使用，哪些不会。这让Tree Shaking成为可能。而像CommonJS那样的动态模块系统就无法进行Tree Shaking。
2. **关闭模块转换功能**：如果你使用了Babel这样的编译工具，需要确保关闭了它们的模块转换功能。否则，Babel可能会把你的ES6模块语法转换为无法进行Tree Shaking的CommonJS模块。
3. **在生产模式下打包**：Webpack默认只在生产模式下进行Tree Shaking，因此在进行打包操作时需要设置mode为production。这样做的原因是，开发模式下更关注构建速度和调试，而在生产模式下，Webpack会使用额外的插件，例如UglifyJS,TerserPlugin来摇掉那些没有被引用的代码, `所以实际上提供shake功能的是压缩插件`。
4. **设置"sideEffects"** ：标识代码没有副作用，帮助编译器更高效的删除无用代码，即使不加也可以达到tree shake的功能 只是这个属性对tree shake 有更好的提效。不过需要注意，如果项目中有引入且执行的模块本身就是副作用（比如一些polyfill），那么需要在sideEffects中将其排除在外，以防止被错误地去除。

  
