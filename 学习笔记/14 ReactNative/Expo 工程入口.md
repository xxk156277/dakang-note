这是 React Native 中“应用启动与导航架构”的知识点，具体属于：

- React Native 应用启动流程
- Expo 工程配置
- Metro 打包入口
- Expo Router 文件路由
- 导航方案选型

## 1. 什么是入口文件

React Native 应用启动时，需要先找到一个 JavaScript 模块，这个模块就是应用入口。

在 Expo 项目中，入口由 `package.json` 的 `main` 字段决定：

```
{
  "main": "node_modules/expo/AppEntry.js"
}
```

它表示启动时先加载 Expo 默认入口。

## 2. 普通 Expo 入口

普通 Expo 项目的调用链大致是：

```
package.json main
  ↓
expo/AppEntry.js
  ↓
项目根目录 App.tsx
  ↓
registerRootComponent(App)
```

因此项目通常使用：

```
App.tsx
```

示例：

```
// 普通 Expo 应用的根组件
import { Text, View } from "react-native";

export default function App() {
  return (
    <View>
      <Text>首页</Text>
    </View>
  );
}
```

这种模式下，页面跳转通常需要自己管理，例如使用 React Navigation。

## 3. Expo Router 入口

如果项目使用：

```
// Expo Router 提供的声明式链接组件
import { Link } from "expo-router";
```

或者存在：

```
app/
  index.tsx
  onboarding.tsx
```

就说明项目采用 Expo Router。

此时入口应改为：

```
{
  "main": "expo-router/entry"
}
```

启动流程变成：

```
package.json main
  ↓
expo-router/entry
  ↓
初始化路由系统
  ↓
读取 app/ 目录
  ↓
根据文件路径生成页面路由
```

例如：

```
app/index.tsx        → /
app/onboarding.tsx   → /onboarding
app/profile.tsx      → /profile
```

页面跳转：

```
// 使用文件路径跳转到 app/onboarding.tsx
import { Link } from "expo-router";
import { Text } from "react-native";

export default function Home() {
  return (
    <Link href="/onboarding">
      <Text>开始使用</Text>
    </Link>
  );
}
```

## 4. 如何判断项目使用哪种入口

重点检查三个地方：

```
package.json 的 main
```

```
是否存在 app/ 目录
```

```
是否引用 expo-router 的 Link、Stack、useRouter
```

判断规则：

|特征|普通 Expo|Expo Router|
|---|---|---|
|入口|`expo/AppEntry.js`|`expo-router/entry`|
|页面目录|根目录 `App.tsx`|`app/`|
|路由方式|手动配置|文件即路由|
|常用 API|React Navigation|`Link`、`Stack`、`useRouter`|

## 5. 常见错误

### 安装了 Router，但没有修改入口

会出现：

```
找不到模块或路由无法工作
```

因为安装依赖不等于启用启动器。

### 使用了 `Link`，但仍然使用普通 Expo 入口

`Link` 属于 Router 运行时能力，必须由：

```
"main": "expo-router/entry"
```

启动。

### 混用 `App.tsx` 和 `app/`

这两种是不同的应用组织方式。应先选择一种：

- 小型应用：普通 `App.tsx`
- 多页面应用：Expo Router 的 `app/` 文件路由

核心记忆：

> `main` 决定谁负责启动应用；入口启动器决定应用采用哪套页面组织方式。