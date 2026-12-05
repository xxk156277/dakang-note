## 本期优化及效果

1. 优化微前端调用方式，降低内存
2. 通过配置实现treeshaking和按需引入，降低包体积

**效果：**

内存稳定200MB左右，LCP模拟TP90情况下减少0.4-0.5秒（实际情况待验证）

![](https://apijoyspace.jd.com/v1/files/QQI16DPWQKRhBHGkEBkv/link)

![](https://apijoyspace.jd.com/v1/files/thrIYkg6j55s6Q66OULR/link)

总打包体积减少1.72MB（压缩后）

![](https://apijoyspace.jd.com/v1/files/hfYPvjjEMBHHr69VdVcA/link)

![](https://apijoyspace.jd.com/v1/files/eAlDoxlsNDPVcM4QGe3t/link)

## **优化具体内容：**

### 1、内存优化

优化内容：首屏期间，微前端只预加载一个子应用（延迟3.5s启动），点击tab时，通过 **microApp.router.push** 访问其他子应用。

效果：页面稳定后，内存稳定在200MB左右

![](https://apijoyspace.jd.com/v1/files/SESUcQBcHxLMaw8zvpBZ/link)

### 2、LCP优化

**1、@antd-design/icons 按需引入**

优化前：只使用30多个图标，但是项目全量引入@antd-design/icons

优化效果：@antd-design/icons包从1.27MB变成154.98KB，整体减少1M左右

1. 先对babel-plugin-import进行如下配置，没有效果

["import", {

"libraryName": "@ant-design/icons",

"libraryDirectory": "es/icons",

"camel2DashComponentName": false

}],

1. 查阅文档后，将presets-env设置为 modules: false，启动treeshaking，按需引入生效了

![](https://apijoyspace.jd.com/v1/files/St0awPcA9rIrlma74YLU/link)

优化前

![](https://apijoyspace.jd.com/v1/files/HaWT1fbqb9Fv1AkRsXcN/link)

优化后

![](https://apijoyspace.jd.com/v1/files/EdpLBpLItpmKhsl09NdV/link)

**2、antdGlobal.less 按需引入**

优化前：项目在首屏阶段手动引用antd全局样式

优化效果：antdGlobal.less从811kb降低到850b（压缩前），减少700kb左右

配置antdGlobal.less按需引入，并注释项目对antd全局样式的手动引用

![](https://apijoyspace.jd.com/v1/files/0LJ2pVHnsk9cZfcwf46G/link)

优化前

![](https://apijoyspace.jd.com/v1/files/YTbi5AtWd6NFHcv9umpi/link)

优化后

![](https://apijoyspace.jd.com/v1/files/AwTmKAzuXw9j0UgxlSjr/link)

1. antd 按需引入

优化前：antd 1.41MB

优化后：antd压缩为1.19MB，但是和babel-ui合并为用一个bundle，可以考虑分包

|   |   |   |
|---|---|---|
|优化前|![](https://apijoyspace.jd.com/v1/files/C10IgPQlF9jVptxx54bG/link)|![](https://apijoyspace.jd.com/v1/files/Ai2wI2zg8sJGgTrxTa5U/link)|

|   |   |   |   |
|---|---|---|---|
|优化后|优化后|![](https://apijoyspace.jd.com/v1/files/rYOG914b5RTuNKwpYDst/link)|![](https://apijoyspace.jd.com/v1/files/uOorhEebhGhxByGyaPe9/link)|

1. 将antd和babel-ui分成两个单独的包

|   |   |
|---|---|
|![](https://apijoyspace.jd.com/v1/files/cujZLymu1mKdDDWgZXIp/link)|![](https://apijoyspace.jd.com/v1/files/pYWcL2gIAIhVjjgBq3hF/link)|

效果：antd和babel-ui并行加载，LCP略微变快，再按需引入以及单独打包基础上，antd和babel-ui的包体积仍然很大，后续考虑DDL缓存

1. 将Share拆成一个包

|   |   |   |
|---|---|---|
|优化前|![](https://apijoyspace.jd.com/v1/files/vxLwoFXsT5PbxolaJeIN/link)|![](https://apijoyspace.jd.com/v1/files/Riu6GVQlud4G4HkH7ySD/link)|
|优化后|![](https://apijoyspace.jd.com/v1/files/TFJTBiXrUqZcDbZHU8a0/link)|![](https://apijoyspace.jd.com/v1/files/1UkkBcJGs4RfknszqtPE/link)|

## 下期优化

1. 搭建页和列表页的内存会相互影响，开启搭建页，刷新列表页，内存从240MB开始起跳
2. 对项目列表home页中，非首屏的组件进行整体封装并懒加载，尝试在首屏阶段不引入babelUI