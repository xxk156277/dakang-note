

Expo 是基于 React Native 的开发工具链，用于简化移动端项目的创建、运行、调试和构建。

## 1. 创建工程

```
# 创建一个新的 Expo 工程
npx create-expo-app@latest my-app

# 进入项目目录
cd my-app

# 启动开发服务器
npx expo start
```

启动后可以选择：

- `i`：运行 iOS 模拟器
- `a`：运行 Android 模拟器
- `w`：运行 Web
- 使用 Expo Go 扫描二维码

## 2. 常见目录结构

```
my-app/
├── App.tsx              # 普通 Expo 应用入口
├── app.json             # Expo 工程配置
├── package.json         # 依赖和脚本配置
├── assets/              # 图片、字体等静态资源
├── components/          # 可复用组件
├── node_modules/        # 安装的依赖
└── metro.config.js      # Metro 打包配置
```

如果使用 Expo Router，结构通常变为：

```
app/
├── _layout.tsx          # 路由根布局
├── index.tsx            # 首页，对应 /
└── profile.tsx          # 个人页，对应 /profile
```

## 3. 应用入口

普通 Expo 项目通常配置：

```
{
  "main": "node_modules/expo/AppEntry.js"
}
```

启动链路是：

```
AppEntry.js → App.tsx → registerRootComponent
```

如果使用 Expo Router：

```
{
  "main": "expo-router/entry"
}
```

启动链路变为：

```
expo-router/entry → app/目录 → 页面路由
```

## 4. `app.json` 配置

`app.json` 用于配置应用名称、图标、启动页和平台信息：

```
{
  "expo": {
    "name": "my-app",
    "slug": "my-app",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/icon.png"
  }
}
```

常见配置：

- `name`：应用显示名称
- `slug`：项目标识
- `version`：应用版本
- `icon`：应用图标
- `splash`：启动屏
- `ios`：iOS 配置
- `android`：Android 配置
- `plugins`：Expo 插件配置

## 5. 常用开发命令

```
# 启动开发服务器
npx expo start

# 清除 Metro 缓存后启动
npx expo start --clear

# 检查项目依赖是否匹配
npx expo install --check

# 安装与当前 Expo SDK 匹配的依赖
npx expo install react-native-safe-area-context

# 生成原生工程
npx expo prebuild

# 运行 Android
npx expo run:android

# 运行 iOS
npx expo run:ios
```

## 6. Expo 与 React Native 的关系

React Native 提供：

- `View`
- `Text`
- `Image`
- `Pressable`
- 原生模块能力

Expo 提供：

- 工程创建
- 开发服务器
- 图片、相机、定位等模块
- 原生配置管理
- 构建和发布工具

可以理解为：

```
React Native = 跨平台 UI 框架
Expo = React Native 的工程工具链和扩展生态
```

## 7. 核心记忆

Expo 工程主要关注四件事：

1. `package.json`：依赖和入口
2. `App.tsx` 或 `app/`：页面入口
3. `app.json`：应用配置
4. `expo start`：启动开发环境

判断项目结构时，先看 `package.json` 的 `main`，再看项目使用的是 `App.tsx` 还是 `app/` 目录。