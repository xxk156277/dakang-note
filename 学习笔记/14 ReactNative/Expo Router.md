## 一、Expo Router 是什么

Expo Router 是 Expo 生态中的文件路由方案，用文件和目录结构描述应用页面与导航关系。

它建立在 React Navigation 之上，但开发者不需要手动维护大量路由配置。

核心映射：

```
app/index.tsx        → /
app/onboarding.tsx   → /onboarding
app/profile.tsx      → /profile
```

## 二、如何启用

`package.json` 中使用 Router 入口：

```
{
  "main": "expo-router/entry"
}
```

安装依赖：

```
# 安装 Expo Router
npx expo install expo-router

# 安装导航运行所需依赖
npx expo install react-native-screens react-native-safe-area-context expo-linking expo-constants
```

基本目录：

```
app/
├── _layout.tsx       # 根布局和导航容器
├── index.tsx         # 首页，对应 /
└── onboarding.tsx    # 引导页，对应 /onboarding
```

根布局示例：

```
// 配置整个应用的导航栈
import { Stack } from "expo-router";

export default function Layout() {
  return <Stack />;
}
```

## 三、文件路由规则

### 1. 普通页面

```
app/index.tsx       → /
app/settings.tsx    → /settings
```

### 2. 嵌套路由

```
app/
├── index.tsx
└── settings/
    ├── index.tsx
    └── account.tsx
```

对应：

```
/                    → app/index.tsx
/settings             → app/settings/index.tsx
/settings/account     → app/settings/account.tsx
```

### 3. 动态路由

```
app/user/[id].tsx
```

可以匹配：

```
/user/100
/user/200
```

读取参数：

```jsx
// 读取动态路由中的 id 参数
import { useLocalSearchParams } from "expo-router";
import { Text } from "react-native";

export default function UserPage() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return <Text>用户 ID：{id}</Text>;
}
```

### 4. `_layout.tsx`

以下划线开头的文件通常不是普通页面，而是布局文件：

```
app/_layout.tsx
app/settings/_layout.tsx
```

它可以定义：

- 页面栈；
- Tab 导航；
- 页面标题；
- 认证拦截；
- 子页面共享布局。

### 5. 导航整体模型

Expo Router 可以把“文件、URL 和导航层级”看成一条映射链：

```
页面文件
  ↓
自动生成路由
  ↓
_layout.tsx 组织导航结构
  ↓
Link 或 router 执行页面跳转
```

例如：

```
app/onboarding.tsx       → /onboarding
app/(auth)/sign-in.tsx    → /sign-in
app/(auth)/sign-up.tsx    → /sign-up
```

其中：

- 普通文件会自动成为页面路由；
- `(auth)` 这类括号目录用于分组，不会出现在 URL 中；
- `_layout.tsx` 用于管理同一层级页面的 Stack、Tabs 或共享布局；
- `app/(tabs)/` 通常用于组织底部 Tab 页面；
- `Link` 用于声明式跳转，`router.push()` 用于命令式跳转。

底部 Tab 可以这样组织：

```
app/
└── (tabs)/
    ├── _layout.tsx
    ├── index.tsx
    ├── subscriptions.tsx
    └── settings.tsx
```

`app/(tabs)/_layout.tsx` 负责配置底部 Tab，页面文件负责具体内容。路由分组和 Tab 分组都体现了 Expo Router 的核心思想：用目录结构表达页面组织关系，同时避免编写大量集中式路由配置。

## 四、页面跳转

### Link 声明式跳转

```tsx
// 声明一个指向 onboarding 页面的链接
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

### router 命令式跳转

```tsx
// 通过代码主动跳转页面
import { useRouter } from "expo-router";
import { Button } from "react-native";

export default function Home() {
  const router = useRouter();

  return (
    <Button
      title="开始使用"
      onPress={() => {
        // 跳转到 onboarding 页面
        router.push("/onboarding");
      }}
    />
  );
}
```

### 路由分组与按钮跳转

以括号命名的目录是路由分组，例如：

```
app/
├── (auth)/
│   ├── _layout.tsx
│   ├── sign-in.tsx
│   └── sign-up.tsx
└── index.tsx
```

`(auth)` 只用于组织代码和复用布局，不会出现在最终 URL 中：

```
app/(auth)/sign-in.tsx  → /sign-in
app/(auth)/sign-up.tsx  → /sign-up
```

可以在 `app/(auth)/_layout.tsx` 中统一配置登录、注册页面的导航样式、标题或鉴权布局。

`Link` 负责跳转，但不一定适合作为带背景和内边距的原生按钮。使用 `asChild` 后，`Link` 会把导航能力交给子组件，由 `Pressable` 负责点击和视觉样式：

```tsx
// Link 负责导航，Pressable 负责按钮行为和样式
import { Link } from "expo-router";
import { Pressable, Text } from "react-native";

export default function Home() {
  return (
    <Link href="/(auth)/sign-in" asChild>
      <Pressable className="mt-4 rounded bg-blue-500 px-4 py-2">
        <Text className="text-white">登录</Text>
      </Pressable>
    </Link>
  );
}
```

职责可以记成：

```
Link       → 导航能力
Pressable  → 点击行为和按钮样式
asChild    → 让子组件成为实际可点击元素
```

## 五、背后的核心思想

### 1. 从“配置路由”变成“组织文件”

传统导航通常需要集中配置：

```tsx
// 手动注册页面和路径
<Stack.Screen name="Home" component={HomeScreen} />
<Stack.Screen name="Profile" component={ProfileScreen} />
```

Expo Router 则通过文件表达：

```
app/index.tsx
app/profile.tsx
```

文件本身就是路由声明。

### 2. 路由是应用结构的投影

目录结构不只是代码存放位置，还描述了用户可以访问的页面层级：

```
文件目录结构 ≈ 页面导航结构
```

因此开发者可以通过查看 `app/` 目录快速理解应用页面。

### 3. 约定优于配置

Expo Router 使用约定减少显式配置：

- `index.tsx` 表示当前目录首页；
- `[id].tsx` 表示动态参数；
- `_layout.tsx` 表示共享布局；
- `(group)` 表示分组但不出现在 URL 中。

这体现的是“约定优于配置”思想。

### 4. 路由天然连接深层链接

因为页面有稳定路径：

```
/profile
/user/100
/settings/account
```

外部链接、通知、二维码和 Web URL 都可以直接定位到页面。

移动端页面不再只是“从某个按钮点进去的组件”，而是具有可访问地址的应用资源。

## 六、Expo Router 与 React Navigation 的关系

Expo Router 不是完全替代 React Navigation，而是对其进行更高层的组织。

```
Expo Router
    ↓
React Navigation
    ↓
React Native 原生导航能力
```

Expo Router 负责：

- 文件与路由映射；
- 页面发现；
- 路径和深层链接；
- 导航结构约定。

React Navigation 负责：

- Stack；
- Tabs；
- Drawer；
- 页面导航状态；
- 原生导航行为。

## 七、什么时候适合使用

适合：

- 页面较多的应用；
- 需要深层链接；
- 需要 Tab、Stack 嵌套；
- 希望目录结构表达页面结构；
- 同时支持移动端和 Web 的项目。

普通 `App.tsx` 更适合：

- 页面很少；
- 只是做组件实验；
- 不需要复杂导航；
- 希望显式掌控启动流程。

## 八、常见误区

### 误区一：安装依赖就自动启用

安装 `expo-router` 后，还需要修改：

```
{
  "main": "expo-router/entry"
}
```

### 误区二：`App.tsx` 和 `app/` 可以同时作为入口

它们属于两套入口模型。使用 Router 后，页面通常放在 `app/` 中。

### 误区三：把 `_layout.tsx` 当普通页面

`_layout.tsx` 主要用于定义导航容器和共享布局，不代表一个具体 URL 页面。

## 总结

Expo Router 的本质是：

> 用文件系统描述页面，用约定减少配置，用路径统一导航、深层链接和页面结构。

记忆方式：

```
main 决定启动谁
app/ 决定有哪些页面
_layout.tsx 决定页面如何组织
Link/router 决定如何跳转
```

掌握这四点，就能理解 Expo Router 的大部分基础行为。
