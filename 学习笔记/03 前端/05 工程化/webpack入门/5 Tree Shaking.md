### 一、问答

#### Tree Shaking 的原理是什么？

Tree Shaking 是构建阶段基于 ESM 静态结构分析模块导入导出关系，标记未使用的导出，再结合压缩阶段删除不可达或未使用代码。它依赖代码本身没有不可安全删除的副作用。
#### 为什么 CommonJS 不利于 Tree Shaking？

CommonJS 的 require 和 exports 更偏运行时机制，可以动态 require、动态访问导出对象属性，构建工具很难在编译阶段准确判断哪些导出被使用，所以 Tree Shaking 效果通常不如 ESM。
#### 什么是副作用

模块被 import 后，即使你没有使用它的导出，它也会影响外部环境。
#### sideEffects  是干什么的？

sideEffects 用来告诉 webpack 哪些模块是否有副作用。设置为 false 表示未被使用的模块可以被安全删除。但 CSS、polyfill、全局注册等模块通常有副作用，需要通过数组形式保留，比如 ["*.css"]。


学完今天，你要能回答：

1. Tree Shaking 是什么？为什么它依赖 ESM？
2. 什么情况下 Tree Shaking 会失效？
3. Code Splitting 是什么？动态  import()  为什么能分包？
4. splitChunks  是怎么抽公共依赖的？
5. 为什么生产文件名要用  contenthash？
6. runtimeChunk  解决什么缓存问题？
7. 怎么看懂  dist  目录里的产物？

### 二、生产优化的三个问题

假设你有一个应用：

```text
React React Router Lodash ECharts 业务页面 20 个 组件库 1 套
```

如果全部打进一个  main.js：

```js
main.js 2.8MB
```

会出现三个问题：

1. 用户首屏要下载太多代码
2. 用户可能根本不会进入某些页面，但也被迫下载
3. 改一行业务代码，整个  main.js hash 变化，缓存失效

所以生产优化要做三件事：

```text
Tree Shaking：删除没用代码
Code Splitting：把代码拆开，按需加载
缓存策略：没变的文件不要重新下载
```

### 三、Tree Shaking 是什么？

Tree Shaking 字面意思是“摇树”。

可以理解为：

> 构建时移除没有被使用的导出代码。

例子：

```js
// src/math.js
export function add(a, b) { return a + b }
export function minus(a, b) { return a - b }
export function multiply(a, b) { return a \* b }
```

业务只用了：

```js
// src/index.js
import { add } from './math' console.log(add(1, 2))
```

那么生产构建时，minus  和  multiply  有机会被移除。

### 四、为什么 Tree Shaking 依赖 ESM？

因为 ESM 是静态结构：

```js
import { add } from "./math";
```

构建工具在代码运行前就知道：

```js
index.js 从 math.js 里导入了 add minus 没有被导入 multiply 没有被导入
```

CommonJS 更难分析：

```js
const methodName = getMethodName()
const math = require('./math') math[methodName]()
```

这里实际用了哪个导出，要运行时才知道。

所以一句话：

```js
ESM 更适合 Tree Shaking，因为 import/export 可以在编译阶段静态分析。
```

### 五、webpack 里 Tree Shaking 需要什么条件？

webpack 生产环境默认会做 Tree Shaking，但要满足几个条件。

#### 1. 使用 ESM

推荐：

```js
export function add() {}
import { add } from "./math";
```

不推荐：

```js
module.exports = {} const math = require('./math')
```

#### 2. 开启生产模式

```js
module.exports = { mode: "production" };
```

mode: 'production'  会启用一系列优化，包括标记未使用导出和压缩删除死代码。

#### 3. 不要提前把 ESM 转成 CommonJS

Babel 配置要注意。

推荐：

```js
["@babel/preset-env", { modules: false }];
```

很多现代配置默认不会转换模块，但你要理解这个点：

```js
如果 Babel 先把 import/export 转成 require/module.exports
webpack 就更难做 Tree Shaking
```

#### 4. 正确声明 sideEffects

package.json：

```js
{ "sideEffects": false }
```

这表示：

```text
我的模块没有副作用，未使用的模块可以安全删除。
```

但如果你有全局 CSS import：

```js
import "./style.css";
```

就不能粗暴地写  sideEffects: false，否则 CSS 可能被误删。

更安全写法：

```bash
{ "sideEffects": [ "*.css" ] }
```

意思是：

```text
JS 模块大多无副作用，但 CSS 文件有副作用，不能随便删。
```

### 六、什么是副作用？

副作用就是：

> 模块被 import 后，即使你没有使用它的导出，它也会影响外部环境。

例如：

```js
// polyfill.js
Array.prototype.first = function () {
	return this[0];
};
```

```js
import "./polyfill";
```

这个模块没有导出任何东西，但 import 后修改了全局对象。

这就是副作用。

再比如：

```js
import "./style.css";
```

CSS import 会改变页面样式，也属于副作用。

所以 Tree Shaking 不是“没用导出就一定删”，还要判断删掉是否会改变程序行为。

> Tree Shaking 不是只看有没有 export，而是还要看模块顶层代码执行后会不会影响外部世界；但  sideEffects: false  会强烈告诉 webpack“放心删”，所以有初始化逻辑的文件一定要排除出来。

### 七、Tree Shaking Demo

创建：

```js
// src/utils.js
export function used() {
	console.log("used");
}
export function unused() {
	console.log("unused");
}
js;
// src/index.js
import { used } from './utils' used()
```

生产构建后搜索：

```bash
grep -R "unused" dist
```

如果没有搜到，说明被删除了。

如果还能搜到，检查：

1. 是否是  mode: 'production'
2. Babel 是否保留 ESM
3. 是否有副作用导致不能删
4. 是否搜索的是 source map

### 二十、今日练习

#### 练习 1：验证 Tree Shaking

创建：

```js
// src/math.js
export function add(a, b) {
	return a + b;
}
export function unused() {
	console.log("unused");
}
```

只使用  add。生产构建后搜索  unused，看看是否被移除。

#### 练习 2：添加动态 import

创建：

```js
// src/heavy.js
export function runHeavyTask() {
	console.log("heavy task loaded");
}
```

入口：

```js
document.getElementById("load").addEventListener("click", () => {
	import("./heavy").then((module) => {
		module.runHeavyTask();
	});
});
```

构建后观察是否多了异步 chunk。

#### 练习 3：观察 contenthash

连续构建两次，不改代码。
观察文件名 hash 是否稳定。
然后只改业务代码，再构建。

观察：

```text
main hash 是否变化？
vendors hash 是否保持？
runtime hash 是否变化？
```

### 二十一、今日面试题


#### 5. 为什么要配置 runtimeChunk？

参考回答：

webpack runtime 包含模块加载、chunk 映射等运行时代码。如果 runtime 混在业务 chunk 中，异步 chunk 关系变化可能导致主包 hash 变化。runtimeChunk: 'single' 可以把运行时代码单独抽出，让业务代码和第三方依赖的缓存更稳定。

### 二十二、今日总结

今天你要记住这条生产优化主线：
Tree Shaking：删掉没用代码
Code Splitting：拆开暂时不用的代码
contenthash：让没变的文件继续走缓存
runtimeChunk：让 hash 更稳定
splitChunks：抽公共依赖，减少重复和提升缓存利用
不要一上来追求复杂配置。
真实项目优化顺序建议是：

1. 先能稳定构建
2. 再看产物分析
3. 找最大依赖和重复依赖
4. 对路由和重模块做懒加载
5. 配好 contenthash 和长期缓存
