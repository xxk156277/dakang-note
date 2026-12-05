### 面试提问

#### webpack 的核心流程是什么？

WebPack, 从 entry 开始读入口模块，解析模块中的 import 或者 require，递归收集所有依赖，形成模块依赖图。通过 Loader 转化不同类型的模块，通过 Plugin 介入构建生命周期，最终生成 Bundle、Chunk 和 Asset。

#### Bundler 为什么需要 AST？

因为源码本质是字符串，直接使用字符串或正则分析 import 是不可靠的。AST 把代码变成结构化的数据，构建工具可以准确找到 ImportDeclaration、变量声明、函数调用等语法节点。

#### Webpack 为什么要从入口文件开始递归分析？

因为 Webpack 不知道哪些模块是真正被使用到的，只有从入口开始递归分析依赖，才可以获取模块依赖图

#### 为什么要把每个模块包裹成函数？

给每个模块创建单独的作用域，避免不同模块之间有变量互相污染。同时参数可以注入 require、module、exports，从而模拟模块系统。

#### Mapping 的作用是什么？

mapping 用来记录当前模块内部的相对依赖路径和模块 id 之间的关系。运行时调用 require('./xxx.js') 时，localRequire 会通过 mapping 找到对应模块 id，然后执行真正的 require(id)。

#### 为什么正则去匹配 import 是不可靠的

因为  import  不是“普通文本模式”，它是  JavaScript  语法的一部分。正则只能看字符串表面，很难理解“这段  import  是语法，还是注释、字符串、动态表达式、特殊语法的一部分”。

#### babel三个包
- `@babel/parser`：负责将代码解析为抽象语法树
- `@babel/traverse`：遍历抽象语法树的工具，我们可以在语法树中解析特定的节点，然后做一些操作，如`ImportDeclaration`获取通过`import`引入的模块,`FunctionDeclaration`获取函数
- `@babel/core`：代码转换，如ES6的代码转为ES5的模式

#### require 跟 module.exports 在 Bundle 里是怎么模拟出来的？

```
require(0)
↓
找到入口模块函数
↓
创建 module.exports
↓
执行入口模块
↓
入口模块 require('./message.js')
↓
localRequire 根据 mapping 找到模块 1
↓
require(1)
↓
执行 message.js
↓
返回 message.js 的 module.exports
↓
入口模块继续执行
```

### 学习笔记

#### mini bundler 流程图

```text
读取入口文件
↓
解析import
↓
递归收集依赖
↓
成依赖图
↓
输出bundle.js
↓
浏览器运行
```

#### bundler 的核心模型

1. 读取文件
2. 找到 import
   源码是字符串，直接用正则去找 import 是不可靠的
   所以需要先把源码转换成 AST 树，AST 数是代码的结构化描述

```ts
import {message} from './message.js'
↓
// 上述代码会被解析成类似以下的结构
ImportDeclaration
|-imported: message
|-source: ./message
```

3. 构建依赖图
4. 生成 bundle

```js
(function (modules) {
	function require(id) {
		// 找到模块并执行
	}
	require(入口模块);
})({
	模块1: function (require, module, exports) {},
	模块2: function (require, module, exports) {},
});
```

#### babel 插件

[[2.5 babel插件简单介绍]]

#### mini-bundler 完整代码

```js
const fs = require("fs");
const path = require("path");
const parser = require("@babel/parser");
const traverse = require("@babel/traverse").default;
const { transformFromAstSync } = require("@babel/core");

let id = 0;

function createAsset(filename) {
	const source = fs.readFileSync(filename, "utf-8");

	const ast = parser.parse(source, {
		sourceType: "module",
	});

	const dependencies = [];

	traverse(ast, {
		ImportDeclaration({ node }) {
			dependencies.push(node.source.value);
		},
	});

	const { code } = transformFromAstSync(ast, source, {
		presets: ["@babel/preset-env"],
	});

	return {
		id: id++,
		filename,
		dependencies,
		code,
	};
}

function createGraph(entry) {
	const mainAsset = createAsset(entry);
	const queue = [mainAsset];

	for (const asset of queue) {
		const dirname = path.dirname(asset.filename);

		asset.mapping = {};

		asset.dependencies.forEach((relativePath) => {
			const absolutePath = path.join(dirname, relativePath);
			const child = createAsset(absolutePath);

			asset.mapping[relativePath] = child.id;

			queue.push(child);
		});
	}

	return queue;
}

function bundle(graph) {
	let modules = "";

	graph.forEach((module) => {
		modules += `
${module.id}: [
function(require, module, exports) {
${module.code}
},
${JSON.stringify(module.mapping)}
],
`;
	});

	const result = `
;(function(modules) {
function require(id) {
const [fn, mapping] = modules[id]

function localRequire(relativePath) {
return require(mapping[relativePath])
}

const module = { exports: {} }

fn(localRequire, module, module.exports)

return module.exports
}

require(0)
})({${modules}})
`;

	fs.mkdirSync("./dist", { recursive: true });
	fs.writeFileSync("./dist/bundle.js", result);
}

const graph = createGraph("./src/index.js");
bundle(graph);
```

```js
// 最终生成的结果

(function (modules) {
	function require(id) {
		const [fn, mapping] = modules[id];

		function localRequire(relativePath) {
			return require(mapping[relativePath]);
		}

		const module = { exports: {} };

		fn(localRequire, module, module.exports);

		return module.exports;
	}

	require(0);
})({
	0: [
		function (require, module, exports) {
			"use strict";

			var _message = require("./message.js");
			console.log(_message.message);
		},
		{ "./message.js": 1 },
	],

	1: [
		function (require, module, exports) {
			"use strict";

			Object.defineProperty(exports, "__esModule", {
				value: true,
			});
			exports.message = void 0;
			var _name = require("./name.js");
			var message = (exports.message = "hello ".concat(_name.name));
		},
		{ "./name.js": 2 },
	],

	2: [
		function (require, module, exports) {
			"use strict";

			Object.defineProperty(exports, "__esModule", {
				value: true,
			});
			exports.name = void 0;
			var name = (exports.name = "webpack learner");
		},
		{},
	],
});
```

#### 为什么给模块分配 ID

打包之后，文件路径不再是真实的模块边界，Bundler 需要一个稳定的标识来管理模块，最后运行时也是通过 ID 找模块；
真实的线上环境，这个 ID 应该是个哈希值。

#### 为什么要有 mapping？

模块的内部都是相对路径，但打包时系统所用的都是 ID，所以需要一个 ID 和相对路径的映射表。
localRequire 就是通过相对路径找 id

#### 为什么要把模块包成函数？

如果直接把所有代码都包在一起，就会有变量的冲突
函数作用域解决了模块隔离的问题

#### 这个 Mini Bundler 还缺少什么东西？

Mini Bundler 完成了 Webpack 的基础骨架，它支持从入口开始、分析依赖图、生成可运行的 Bundle。
Mini Bundler 还缺少以下内容：

1. 没有 Loader
2. 没有 Plugin
3. 不支持 CSS、图片、循环依赖、缓存、代码分割、source map、 node modules 解析、别名

```json
// 依赖图
[
	{
		"id": 0,
		"filename": "./src/index.js",
		"dependencies": ["./message.js"],
		"code":
			"\"use strict\";\n" +
			"\n" +
			"var _message = require(\"./message.js\");\n" +
			"console.log(_message.message);",
		"mapping": { "./message.js": 1 }
	},
	{
		"id": 1,
		"filename": "src/message.js",
		"dependencies": ["./name.js", "./time.js"],
		"code":
			"\"use strict\";\n" +
			"\n" +
			"Object.defineProperty(exports, \"__esModule\", {\n" +
			"  value: true\n" +
			"});\n" +
			"exports.message = void 0;\n" +
			"var _name = require(\"./name.js\");\n" +
			"var _time = require(\"./time.js\");\n" +
			"var message = exports.message = \"hello \".concat(_name.name, \", now is \").concat((0, _time.getTime)());",
		"mapping": { "./name.js": 2, "./time.js": 3 }
	},
	{
		"id": 2,
		"filename": "src/name.js",
		"dependencies": [],
		"code":
			"\"use strict\";\n" +
			"\n" +
			"Object.defineProperty(exports, \"__esModule\", {\n" +
			"  value: true\n" +
			"});\n" +
			"exports.name = void 0;\n" +
			"var name = exports.name = 'webpack learner';",
		"mapping": {}
	},
	{
		"id": 3,
		"filename": "src/time.js",
		"dependencies": [],
		"code":
			"\"use strict\";\n" +
			"\n" +
			"Object.defineProperty(exports, \"__esModule\", {\n" +
			"  value: true\n" +
			"});\n" +
			"exports.getTime = getTime;\n" +
			"function getTime() {\n" +
			"  return new Data().toLocaleTimeString();\n" +
			"}",
		"mapping": {}
	}
]
```
