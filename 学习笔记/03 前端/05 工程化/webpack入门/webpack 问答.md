### P0：一面必须掌握

#### 1. Webpack 是什么？它解决了什么问题？

Webpack 是以模块依赖图为核心的静态模块打包工具。它从入口开始分析 `import`、`require` 等依赖，将 JavaScript、CSS、图片等资源转换成模块，经过优化后输出浏览器可加载的 bundle。

它主要解决：

- 模块化依赖管理。
- 非 JavaScript 资源转换。
- 代码分割和按需加载。
- Tree Shaking、压缩、文件指纹等生产优化。
- 通过 plugin 扩展构建、开发和发布流程。

#### 2. Webpack 的整体构建流程是什么？

可以按以下链路回答：

1. 读取并合并配置，创建 `Compiler`。
2. 注册配置中的 plugins。
3. 从 entry 开始创建 `Compilation`。
4. 解析模块，使用 loader 转换内容，并递归收集依赖。
5. 形成模块依赖图，根据入口和动态导入生成 chunks。
6. 执行 Tree Shaking、代码分割、压缩等优化。
7. 生成 assets，计算 hash，输出到文件系统。

`Compiler` 表示整个构建生命周期；`Compilation` 表示一次具体编译。

#### 3. Webpack 中 `loader` 和 `plugin` 有什么区别？

loader 负责转换单个模块内容，例如将 TypeScript 转为 JavaScript、将 CSS 转成模块。它本质上是接收源码并返回新源码的函数。

plugin 通过 webpack hooks 介入整个构建生命周期，可以修改 chunks、assets、构建结果或输出额外文件。

简单记忆：

- loader：模块内容转换。
- plugin：构建流程扩展。

#### 4. 如何编写一个简单的 loader？

loader 导出一个函数，接收上一个 loader 的结果或原始资源内容，并返回转换结果：

```js
module.exports = function replaceLoader(source) {
	const options = this.getOptions();
	return source.replaceAll(options.from, options.to);
};
```

配置：

```json
{
	"test": /\.js$/,
	"use": {
		"loader": require.resolve("./replace-loader"),
		"options": { "from": "__VERSION__", "to": "1.0.0" }
	}
}
```

生产级 loader 还要处理缓存、异步转换、Source Map、依赖声明和错误上报。

#### 5. 如何编写一个简单的 plugin？

Plugin 通常是一个带 `apply` 方法的类，通过 `compiler.hooks` 注册回调：

```js
class BuildInfoPlugin {
	apply(compiler) {
		compiler.hooks.done.tap("BuildInfoPlugin", (stats) => {
			console.log(`build hash: ${stats.hash}`);
		});
	}
}

module.exports = BuildInfoPlugin;
```

Plugin 应根据 hook 类型选择 `tap`、`tapAsync` 或 `tapPromise`，并避免在同步 hook 中执行重型阻塞任务。

#### 6. Webpack 和 Vite 有什么区别？

开发环境中，Webpack 通常先构建模块依赖图并生成 bundle，再启动服务；Vite 利用浏览器原生 ESM 按需提供源码模块，只转换当前请求的文件，并预构建较稳定的第三方依赖。

因此 Vite 冷启动和热更新通常更快。Webpack 的优势是生态成熟、配置能力强、复杂历史项目兼容性好。

选型不能只看启动速度，还要考虑生产构建、插件兼容、团队迁移成本和历史架构。

#### 7. 为什么 Vite 开发环境启动更快？

核心原因：

- 源码通过原生 ESM 按需提供，不需要启动前打完整 bundle。
- 第三方依赖提前预构建，减少请求数量并处理 CommonJS 到 ESM 的转换。
- 文件修改后通常只重新转换受影响模块。

随着项目增大，Webpack 启动前需要处理的模块会增加；Vite 启动成本与当前实际请求模块更相关。

#### 8. Tree Shaking 的原理是什么？需要满足哪些条件？

Tree Shaking 是基于静态模块结构做未使用代码消除。构建工具在编译阶段分析 ESM 的 `import/export`，标记被使用的导出，再由压缩阶段删除不可达代码。

常见条件：

- 使用可静态分析的 ESM。
- 生产模式开启优化和压缩。
- 模块没有未声明的副作用，或通过 `sideEffects` 正确描述。
- 避免让动态访问、CommonJS 和副作用阻碍分析。

#### 9. Tree Shaking 为什么可能失效？

常见原因：

- 依赖主要使用 CommonJS，静态分析困难。
- 模块导入时存在副作用，构建工具不能安全删除。
- `sideEffects` 配置错误。
- 使用动态属性访问、动态 `require`。
- barrel file 导入触发了额外模块。
- Babel 等转换提前将 ESM 转成 CommonJS。

验证时不能只看配置，要使用 Bundle Analyzer 或 stats 检查最终产物。

#### 10. 什么是代码分割？Webpack 有哪些代码分割方式？

代码分割是将一个大 bundle 拆成多个 chunk，使资源能够按需或并行加载，减少初始加载成本。

Webpack 常见方式：

- 多入口拆分。
- `SplitChunksPlugin` 抽取公共模块或第三方依赖。
- 动态 `import()` 创建按需 chunk。

拆分需要平衡首屏体积、请求数量、缓存复用和用户交互时延。

#### 11. 动态 `import()` 的工作过程是什么？

Webpack 识别动态 `import()` 后，会把对应模块及依赖生成独立异步 chunk，并在主 bundle 中生成运行时代码。

执行到 `import()` 时，运行时创建资源加载请求；加载成功后注册模块并 resolve Promise，失败则 reject。

生产场景需要处理 loading、加载失败、重试、预加载和旧版本 chunk 失效。

#### 12. 如何分析 Webpack 构建产物和包体积？

常用步骤：

1. 固定构建配置，输出 gzip 前后体积和 stats。
2. 使用 Webpack Bundle Analyzer 查看模块组成、重复依赖和大模块。
3. 检查 chunks 的入口归属、公共依赖和异步加载边界。
4. 对比优化前后的产物和网络传输。
5. 结合 Chrome Network、Coverage、Performance 判断资源是否真正影响用户体验。

#### 13. 如何优化 Webpack 构建速度？

- 缩小 loader 的 `include/exclude` 范围。
- 开启 Webpack 5 filesystem cache。
- 避免昂贵 plugin 重复处理。
- 使用更快的转译、压缩工具。
- 合理使用并行处理，但先评估进程通信成本。
- 减少模块解析范围和无效别名查找。
- 使用构建分析工具定位真实瓶颈。

构建优化要分别测量冷构建、增量构建和 CI 构建。

#### 14. 如何优化 Webpack 构建产物体积？

- Tree Shaking 和正确的 `sideEffects`。
- 按需引入，移除冗余依赖和历史代码。
- 使用动态导入拆分低频功能。
- 统一重复组件库和依赖版本。
- 优化图片、字体等静态资源。
- 合理拆分公共 chunk。
- 使用 Bundle Analyzer 和 bundle budget 持续防回退。

### Tapable 与 Plugin

#### 15. 介绍一下 Webpack 的 Tapable 模块

Tapable 是 Webpack 的事件钩子系统。Webpack 的 `Compiler`、`Compilation` 等核心对象通过 Tapable 暴露生命周期 hooks，Plugin 使用这些 hooks 注册逻辑。

它支持同步、异步、串行、并行，以及 bail、waterfall、loop 等不同控制流程。

#### 16. Tapable 在 Webpack 中承担什么作用？

Tapable 将 Webpack 核心流程与扩展逻辑解耦。核心模块在关键阶段调用 hook，Plugin 根据需求订阅这些阶段，无需直接修改 Webpack 源码。

因此它既是 Plugin 机制的基础，也是 Webpack 内部模块之间组织流程的重要方式。

#### 17. Tapable 的同步钩子和异步钩子有什么区别？

同步钩子要求回调同步完成，使用 `tap` 注册。异步钩子允许回调异步完成，可以使用 `tapAsync` 或 `tapPromise`。

使用时必须匹配 hook 类型。同步 hook 中执行耗时任务会阻塞构建；异步 hook 若忘记回调或返回 Promise，可能导致构建悬挂。

#### 18. `SyncHook`、`SyncBailHook`、`SyncWaterfallHook`、`SyncLoopHook` 分别有什么特点？

- `SyncHook`：依次执行所有订阅者，不关心返回值。
- `SyncBailHook`：某个订阅者返回非 `undefined` 后停止后续执行。
- `SyncWaterfallHook`：前一个订阅者的非 `undefined` 返回值传给下一个。
- `SyncLoopHook`：订阅者返回非 `undefined` 时重新开始循环，直到全部返回 `undefined`。

#### 19. 串行异步钩子和并行异步钩子有什么区别？

串行异步钩子等待前一个订阅者完成后再执行下一个，适合有顺序依赖的任务。

并行异步钩子同时启动多个订阅者，等待全部完成，适合相互独立的任务。

并行不一定更快，任务可能争用 CPU、内存或 I/O。

#### 20. Plugin 如何注册并监听 Webpack 生命周期钩子？

Plugin 在 `apply(compiler)` 中获取 Compiler，并根据目标阶段注册 hook：

```js
class AssetReportPlugin {
	apply(compiler) {
		compiler.hooks.thisCompilation.tap(
			"AssetReportPlugin",
			(compilation) => {
				compilation.hooks.processAssets.tap(
					{
						name: "AssetReportPlugin",

						stage:
							compiler.webpack.Compilation
								.PROCESS_ASSETS_STAGE_SUMMARIZE,
					},

					(assets) => {
						console.log(Object.keys(assets));
					}
				);
			}
		);
	}
}
```

选择 hook 时要明确是在整个编译生命周期还是一次 Compilation 内工作。

#### 21. 某个 Tapable 同步钩子报错导致构建缓存失效，应该如何定位？

建议流程：

1. 记录冷构建和二次构建耗时，确认缓存确实未命中。
2. 开启详细 stats、基础设施日志或构建 profile。
3. 根据错误堆栈找到具体 hook 和 Plugin。
4. 禁用或隔离可疑 Plugin 做单变量对比。
5. 检查 Plugin 是否产生非确定性输出、修改依赖时间戳或直接抛错。
6. 修复后对比缓存命中率和构建耗时。

### Loader

#### 22. loader 的执行顺序是什么？为什么默认从右向左执行？

在 `use: ["style-loader", "css-loader"]` 中，normal 阶段默认从右向左执行：先由 `css-loader` 转换 CSS，再由 `style-loader` 将结果注入页面。

这种顺序使 loader 可以像函数组合一样，将前一个转换结果传给下一个。

#### 23. `pre`、`normal`、`inline`、`post` loader 的执行顺序是什么？

完整链路分 pitch 和 normal 两个阶段：

- pitch 阶段：`post -> inline -> normal -> pre`。
- normal 阶段：`pre -> normal -> inline -> post`。

实际项目应尽量少依赖复杂顺序，否则配置难以理解和维护。

#### 24. loader 的 normal 阶段和 pitching 阶段有什么区别？

pitch 阶段在读取和转换资源前执行，方向与 normal 阶段相反，可以检查剩余请求、准备上下文或提前返回结果。

normal 阶段接收资源内容或上一个 loader 的结果，完成主要内容转换。

#### 25. loader pitch 有什么作用？使用过哪些实际场景？

pitch 常用于：

- 提前返回结果，跳过后续 loader 和资源读取。
- 根据剩余 loader 链动态生成模块代码。
- 实现类似 `style-loader` 的特殊加载链路。
- 在转换前建立上下文或缓存。

它属于进阶机制，普通 loader 通常只需实现 normal 函数。

#### 26. pitch 阶段如何实现 loader 链路熔断？

如果某个 pitch 方法返回非 `undefined` 值，Webpack 会跳过后续 pitch、资源读取和位于其右侧的 normal loader，然后从当前 loader 左侧开始反向执行 normal 阶段。

这使 loader 可以直接生成最终模块代码，而不必继续默认转换链。

#### 27. `style-loader` 的工作原理是什么？

`style-loader` 接收 CSS 模块结果，生成运行时代码，在浏览器执行时创建 `<style>` 标签并把 CSS 注入 DOM。

开发环境中它便于热更新；生产环境通常更适合将 CSS 抽成独立文件，以改善缓存和加载策略。

#### 28. `css-loader` 和 `style-loader` 分别负责什么？

- `css-loader`：解析 CSS 中的 `@import`、`url()` 和 CSS Modules，并将 CSS 转成 JavaScript 模块。
- `style-loader`：在浏览器运行时把 CSS 内容注入 `<style>` 标签。

它们职责不同，通常组合使用。

#### 29. `style-loader` 为什么会使用 pitch 方法？

`style-loader` 需要生成一段运行时代码，并通过内联请求调用后续 CSS 处理 loader 获取 CSS 模块结果。pitch 允许它提前返回这段模块代码并改变默认 loader 执行链路，避免结果被重复处理。

面试中讲清“提前返回、跳过默认链路、手动请求剩余 loader”即可。

#### 30. loader 如何处理异步转换？

通过 `this.async()` 获取回调：

```js
module.exports = function asyncLoader(source, map) {
	const callback = this.async();

	transformAsync(source)
		.then((result) => callback(null, result.code, result.map || map))

		.catch(callback);
};
```

异步 loader 必须确保回调只执行一次，并正确传递错误和 Source Map。

#### 31. loader 如何生成和传递 Source Map？

loader 函数可以接收上一个 loader 的 Source Map，并通过 callback 返回转换后代码和新 map：

```js
module.exports = function loader(source, inputMap) {
	const callback = this.async();

	transform(source, inputMap).then(({ code, map }) => {
		callback(null, code, map);
	});
};
```

每个 loader 应维护映射链路，否则最终调试位置会偏移。

### Chunk、缓存与构建优化

#### 32. 如何设计合理的 chunk 拆分策略？

从用户加载路径出发：

- 首屏必需代码进入初始 chunk。
- 低频、重型功能按路由或交互动态加载。
- 稳定第三方依赖与业务代码适当分离，提升长期缓存。
- 高频共享模块抽公共 chunk，但避免形成超大公共包。

最终通过 Network、Coverage、LCP 和交互加载时间验证。

#### 33. chunk 拆得过大或过小分别有什么问题？

过大：

- 首屏下载、解析和执行成本高。
- 任意改动可能使整个文件缓存失效。

过小：

- 请求和运行时管理开销增加。
- 加载瀑布更复杂。
- 公共依赖可能重复或缓存碎片化。

目标不是 chunk 越小越好，而是与页面加载路径匹配。

#### 34. `splitChunks` 的核心配置和工作思路是什么？

`SplitChunksPlugin` 根据模块共享情况、大小、请求数量和 cache group 等规则，从 chunks 中抽离公共模块。

常见配置关注：

- `chunks`：处理同步、异步或全部 chunks。
- `minSize`、`minChunks`：抽离门槛。
- `maxInitialRequests`、`maxAsyncRequests`：请求数量约束。
- `cacheGroups`：按依赖类型定义拆分策略。

#### 35. 如何抽离公共依赖，同时避免公共包过大？

- 按稳定性和使用范围拆分，而不是把全部 `node_modules` 放进一个 vendor。
- 将大型低频依赖独立异步加载。
- 对基础框架、公共组件和业务共享模块分别设 cache group。
- 使用 `maxSize` 辅助拆分，但结合加载路径验证。
- 防止某个只在少量页面使用的依赖污染全局公共包。

#### 36. 如何利用持久化缓存提升二次构建速度？

Webpack 5 可以使用 filesystem cache，将模块编译结果写入磁盘，在依赖和配置未变化时复用。

需要保证：

- `buildDependencies` 覆盖配置和构建脚本。
- loader/plugin 输出稳定且可缓存。
- 环境变量和外部文件变化能够正确使缓存失效。
- CI 根据环境设计缓存 key。

#### 37. Webpack 缓存为什么会失效？如何定位缓存未命中？

常见原因：

- 配置、loader、plugin 或构建依赖变化。
- 环境变量和路径变化。
- loader/plugin 结果不确定。
- 错误修改文件时间戳或依赖声明。
- 缓存目录被清理或 CI cache key 不稳定。

定位时使用详细日志和 profile，对比缓存命中模块，并逐个隔离可疑 loader/plugin。

#### 38. 如何设计文件名 hash，使浏览器长期缓存与版本更新兼容？

静态资源使用基于内容的文件名，例如 `[name].[contenthash].js`。内容不变时文件名稳定，可长期缓存；内容变化时文件名变化。

HTML 通常不做长期强缓存，保证它能及时引用新资源。还要尽量稳定 runtime 和 chunk ID，避免无关模块变化导致大量 hash 改变。

#### 39. `hash`、`chunkhash`、`contenthash` 有什么区别？

- `hash`：通常与整个构建相关，一个变化可能影响多个文件。
- `chunkhash`：与 chunk 内容相关。
- `contenthash`：与具体 asset 内容相关，更适合长期缓存。

现代生产配置通常优先使用 `contenthash`，并结合稳定模块和 chunk ID。

#### 40. 如何减少构建过程中 loader 和 plugin 的处理范围？

- loader 配置明确 `include/exclude`。
- 只对需要转换的文件类型启用对应 loader。
- 避免对 `node_modules` 做昂贵转译，除非确有兼容需求。
- Plugin 只在目标环境启用。
- 在 hook 中尽早过滤无关 assets/modules。
- 缓存可重复使用的计算结果。

#### 41. 多进程构建一定更快吗？有哪些额外成本？

不一定。多进程有启动、序列化、进程通信和内存成本。任务很小、机器 CPU 有限或 CI 资源受限时，反而可能更慢。

应先确认瓶颈是 CPU 密集型转换或压缩，再通过基准测试决定并发数。

#### 42. Source Map 有哪些类型？生产环境如何选择？

Source Map 在构建速度、映射精度、文件体积和源码暴露之间取舍。

生产环境常见选择：

- 生成独立 map 并只上传到错误监控平台，不公开部署。
- 使用不包含完整源码的映射形式降低泄露风险。
- 对安全要求高的系统禁用公开 Source Map。

最终根据线上错误定位需求和安全要求选择。

### 性能场景题

#### 43. 针对项目首屏卡顿，你做过哪些代码分割和构建产物优化？

建议回答：

> 我先用 Bundle Analyzer 和 Network 分析首屏资源，定位冗余组件库、历史无效业务代码和非首屏功能。随后通过按需引入、Tree Shaking、删除冗余依赖、统一 UI 组件、功能下线和低频模块拆分降低首屏成本。最终 gzip 后全量加载资源从 14.43MB 降至 4.28MB。

>

> 同时我会强调，LCP 改善不是只来自构建产物，接口链路拆分也是主要贡献项。

#### 44. 如何判断首屏慢是因为资源体积、资源数量，还是 JS 执行耗时？

- Network：查看下载体积、请求数量、瀑布流和阻塞关系。
- Performance：查看 JS parse/compile/execute、long task 和主线程占用。
- Coverage：查看首屏加载但未使用的代码。
- CPU/网络限速：观察弱网和低端机下瓶颈变化。

下载慢但主线程空闲偏资源问题；资源到达后主线程长时间忙碌偏解析执行问题。

#### 45. 包体积减少后，为什么 LCP 不一定同比下降？

LCP 还受接口等待、LCP 元素类型、资源优先级、图片加载、JS 执行、渲染和缓存命中影响。

删除的代码如果本来就不阻塞 LCP，体积下降可能主要改善后续交互或弱网体验，而不会同比改善 LCP。

#### 46. 如何证明某次包体积优化真实改善了用户体验？

建立单变量对照：

- 固定页面、账号、数据量、缓存、网络和 CPU。
- 对比资源传输体积、下载时间、JS 执行时间、LCP 和长任务。
- 每个优化项使用独立实验分支。
- 上线后观察真实用户 TP90 等指标和错误率。

包体积下降是技术结果，用户指标改善才是体验证据。

#### 47. 如果主包体积很大，如何确定优先拆分哪些模块？

优先识别：

- 首屏不需要但体积大的模块。
- 低频路由和低频功能。
- 大型编辑器、图表、富文本等重依赖。
- 能独立缓存且更新频率低的模块。

使用 Bundle Analyzer、Coverage 和真实用户路径判断，不能只按模块大小机械拆分。

#### 48. 动态加载会把下载成本推迟到用户交互阶段，如何避免交互时卡顿？

- 在用户即将使用前预加载，例如 hover、空闲时间或进入相关页面后。
- 提供 loading 和失败重试。
- 拆分边界不要过大。
- 对高概率下一步功能使用 prefetch。
- 缓存已加载模块。

核心是在首屏成本和后续交互延迟间做取舍。

#### 49. 如何使用 preload、prefetch？使用不当有什么风险？

- preload：当前页面很快需要的高优先级资源。
- prefetch：未来可能需要的低优先级资源。

风险：

- preload 过多会争抢首屏关键资源带宽。
- prefetch 可能浪费用户流量和缓存空间。
- 错误优先级会让性能变差。

应根据真实加载路径和 Network 瀑布流验证。

#### 50. 第三方依赖重复打包如何排查和治理？

- 使用 Bundle Analyzer、stats 和包管理器依赖树查看重复版本。
- 统一依赖版本，使用 lockfile 和 overrides/resolutions。
- 检查 monorepo 包边界和 peerDependencies。
- 调整模块解析和公共 chunk 策略。
- 避免同一库的 ESM、CommonJS 或不同入口被重复引入。

#### 51. 同时存在多个 UI 组件库时，如何分析和治理？

先分析每个组件库的体积、实际使用组件、样式资源和迁移成本。然后：

- 选定主组件库和新增需求规范。
- 对低使用量组件逐步替换。
- 做兼容适配层，避免一次性大迁移。
- 确认按需引入和样式是否有效。
- 使用 bundle budget 防止重新引入。

#### 52. 如何处理 CommonJS 依赖导致的 Tree Shaking 失效？

- 优先使用依赖提供的 ESM 入口。
- 升级或替换只有 CommonJS 的依赖。
- 避免在业务代码中提前将 ESM 转成 CommonJS。
- 使用按功能子路径导入。
- 对无法优化的依赖独立拆包，并评估是否值得自维护替代。

Webpack 新版本可能改善部分 CommonJS 分析，但不能假设所有 CommonJS 都能完整 Tree Shaking。

#### 53. 如何避免 barrel file 导致无意引入大量模块？

Barrel file 是统一 re-export 的入口。若内部模块存在副作用或工具无法完整分析，可能带入额外代码。

治理方式：

- 对大型库使用明确子路径导入。
- 避免 barrel file 执行初始化副作用。
- 正确配置 `sideEffects`。
- 使用 Bundle Analyzer 验证产物。
- 对组件库提供可 Tree Shaking 的 ESM 导出。

#### 54. 如何建立 bundle size 预算并防止包体积回退？

- 为主包、路由 chunk 和总资源设置 gzip/brotli 预算。
- CI 构建后与基线或主分支对比。
- 超过阈值阻断或要求审批。
- 输出新增大模块和重复依赖报告。
- 定期观察真实页面资源和性能指标。

预算应按加载路径设置，不能只限制总产物大小。

### 通天塔包体积治理

#### 55. 如何发现全量加载资源达到 `14.43MB`？测量口径是什么？

推荐回答：

> 我们先固定典型页面和生产构建配置，使用构建产物统计和 Bundle Analyzer 分析资源组成，再通过浏览器 Network 核对页面实际加载资源。简历中的 14.43MB 使用的是 gzip 后全量加载资源口径，不是源码目录大小。

面试时应补充是否包含图片、字体和异步 chunk，确保前后口径一致。

#### 56. `14.43MB` 和 `4.28MB` 是原始体积、gzip 体积还是实际网络传输体积？

准确口径是 gzip 后全量加载资源体积。

回答时要区分：

- 构建产物原始体积。
- gzip/brotli 压缩后体积。
- 浏览器 Network 实际传输体积。
- 页面当前路径实际加载体积。

优化前后必须使用相同口径。

#### 57. 使用什么工具定位冗余组件库和历史无效代码？

- Webpack Bundle Analyzer：查看模块组成、重复依赖和大模块。
- stats 文件：查看模块、chunk、依赖原因。
- Chrome Network：确认页面实际加载资源。
- Coverage：查看首屏已加载但未使用的代码。
- 代码搜索、路由和埋点：确认历史功能是否仍有入口和调用。

#### 58. 各项优化分别贡献了多少体积收益？

当前材料只有总体结果，没有各项独立贡献数据。建议诚实回答：

> 当时确认了总体从 14.43MB 降至 4.28MB，但没有完整保留每项措施的独立贡献比例，因此我不会现场编数字。更严谨的做法是为按需引入、依赖删除、组件库统一等分别建立实验分支，记录产物差异和用户指标。

#### 59. 如何证明删除的历史业务代码没有线上调用？

- 检查路由、菜单、权限和动态配置入口。
- 全局搜索静态引用和动态加载路径。
- 查询埋点、访问日志和错误监控。
- 与产品、测试和业务方确认下线范围。
- 灰度发布并保留快速回滚能力。

静态搜索无法证明动态配置和运行时加载不存在。

#### 60. 为什么项目中会同时存在多个 UI 组件库？如何统一组件库？

常见原因是历史阶段不同、业务团队并行建设和旧功能迁移不完整。

统一过程：

- 统计各组件库的使用范围和体积。
- 确定主库和新增代码规范。
- 从低风险、低使用量组件逐步替换。
- 使用适配层统一 API 和样式。
- 配合 lint/CI 防止重新引入旧库。

#### 61. 按需引入具体如何实现？只修改 import 写法就一定有效吗？

按需引入可以通过 ESM 子路径导入、组件库插件或动态 `import()` 实现。

只改 import 不一定有效，还要检查：

- 库是否提供可 Tree Shaking 的 ESM。
- 包的 `sideEffects` 是否正确。
- 样式是否仍被全量引入。
- Babel 是否破坏 ESM。
- 最终产物是否真的减少。

#### 62. Tree Shaking 在项目中删除了哪些代码？如何确认它真正生效？

当前材料没有记录具体删除模块，建议回答：

> 我们主要把 Tree Shaking 用于清理未使用导出，并配合按需引入和依赖治理。验证方式不是只看配置，而是对比 Bundle Analyzer、stats 和最终 chunk 内容，确认目标模块未进入产物。

不要声称 Tree Shaking 能删除所有历史业务代码；有副作用或动态引用的代码可能仍需手动删除。

#### 63. 删除冗余依赖时，如何确认它不是某个运行时动态依赖？

- 搜索静态和动态导入。
- 检查配置驱动、远程模块、插件注册和字符串拼接路径。
- 观察真实访问埋点和错误监控。
- 在预发覆盖关键流程。
- 灰度发布并监控模块加载失败。

删除前还应检查间接依赖和构建脚本使用。

#### 64. 功能下线后，如何确保相关代码、资源和路由都从产物中移除？

- 删除入口、路由、菜单和动态配置。
- 删除代码、样式、图片、权限配置和依赖。
- 使用 Bundle Analyzer 和 stats 确认模块不再进入 chunk。
- 检查 Network 确认页面不再请求相关资源。
- CI 增加禁止引用或包体预算。

### 构建与发布风险

#### 65. 包体积优化后，如何验证功能没有回归？

- 单元、组件、集成和 E2E 测试覆盖关键流程。
- 对典型页面做预发回归。
- 对比构建产物和资源加载。
- 灰度发布，监控错误率、白屏、chunk 加载失败和业务指标。
- 保留快速回滚方案。

#### 66. 如何进行灰度发布和监控？

按用户、环境或流量比例逐步放量。灰度阶段重点观察：

- JS 错误、白屏和资源加载失败。
- LCP、长任务、接口错误和业务转化。
- 新旧版本指标对比。

达到阈值后扩大流量，异常则停止放量或回滚。

#### 67. 如果拆包后出现 chunk 加载失败，如何兜底？

- 捕获动态导入失败并提供重试。
- 判断是否是版本更新导致的旧 chunk 失效，提示或自动刷新。
- 使用合理的 CDN 缓存和资源保留策略。
- 上报 chunk URL、页面版本和错误原因。
- 关键能力提供降级 UI。

自动刷新必须防止无限刷新循环。

#### 68. 发布新版本后，旧 HTML 引用了已删除的 chunk 怎么处理？

- 内容 hash 资源使用长期缓存，但发布后保留旧资源一段时间。
- HTML 使用短缓存或不强缓存，尽快引用新资源。
- 采用原子发布，避免 HTML 与静态资源部署不同步。
- 对 chunk 加载失败提供刷新和错误上报。

#### 69. 如何避免 CDN 缓存导致资源版本不一致？

- 资源文件名使用 `contenthash`，避免覆盖同名文件。
- 先上传静态资源，再发布引用它们的 HTML。
- HTML 设置短缓存，静态资源长期不可变缓存。
- 发布过程中保持旧资源可访问。
- 必要时做 CDN 预热和缓存验证。

#### 70. 如果优化导致构建时间显著增加，如何权衡？

比较用户收益和研发成本：

- 用户侧是否显著改善首屏、交互或流量。
- 构建增加发生在本地、CI 还是发布关键路径。
- 是否可以通过缓存、增量构建或只在生产执行降低成本。
- 是否影响发布频率和故障恢复。

不能为了几 KB 体积让每次构建增加数十分钟。

#### 71. 如何在 CI 中防止包体积重新增长？

- 保存主分支构建基线。
- 每个 PR 生成 bundle 体积和模块变化报告。
- 对关键 chunk 设置预算和增量阈值。
- 超限阻断或要求说明与审批。
- 定期更新基线，但不能无条件接受增长。

### 性能收益证明

#### 72. 资源体积从 `14.43MB` 降到 `4.28MB`，对 TP90 LCP 从 `4s` 降到 `2.5s` 的贡献有多少？

当前没有可确认的独立贡献比例。推荐回答：

> 包体积治理降低了下载、解析和执行成本，但 LCP 的主要改进还包括接口链路拆分，其中接口拆分单项约带来 1 秒收益。由于当时没有为每个资源治理动作建立完整单变量实验，我不会把剩余提升全部归因到包体积。

#### 73. 如何设计单变量实验，证明某一项构建优化的收益？

1. 保留基准分支。
2. 实验分支只包含一个优化项。
3. 固定页面、账号、数据量、网络、CPU、缓存和构建模式。
4. 多次采样下载体积、JS 执行、LCP、长任务和错误率。
5. 上线后观察真实用户分位数指标。

#### 74. 如何区分下载耗时、JS 解析编译耗时和执行耗时？

- Network 查看资源请求开始、等待和下载时间。
- Chrome Performance 查看 script parse、compile、evaluate 和函数执行。
- Coverage 判断下载但未使用的代码。
- CPU 降速观察低端机上的解析执行成本。

资源下载完成后主线程仍长时间忙碌，说明瓶颈不只是网络。

#### 75. 弱网、低端机和缓存命中场景下，构建优化收益有什么差异？

- 弱网：压缩体积和首屏请求优先级收益更明显。
- 低端机：减少 JS 解析、编译和执行收益更明显。
- 缓存命中：下载收益降低，但解析执行、内存和缓存失效范围仍会受益。

因此需要分网络、设备和缓存状态观察，而不是只看平均值。

#### 76. 如果资源已经命中强缓存，包体积优化还有哪些收益？

- 首次访问、缓存失效和版本更新时下载更快。
- JS 解析、编译和执行成本可能下降。
- 内存占用和主线程压力可能降低。
- 更新时更小、更稳定的 chunks 能减少缓存失效范围。
- CDN 存储和传输成本下降。
