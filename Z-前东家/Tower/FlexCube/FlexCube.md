下面是根据当前仓库 **实际代码** 整理的「第 5 周 Flexcube」聚焦说明，可直接当学习与面试提纲用。

---

## 1. 三类能力怎么区分（路由 → 页面职责）

三条路由都从 **`babel-module/modules/Flexcube/module.scene.js`** 取不同导出，再包一层 **DndHOC + ReduxHOC**：

```81:86:src/client/babel-module/src/modules/Flexcube/module.scene.js
export default {
    FlexCanvas: DndHOC(ReduxHOC(FlexCanvas)),
    FlexElement: DndHOC(ReduxHOC(FlexElement)),
    FlexLibrary: DndHOC(ReduxHOC(FlexLibrary)),
    FlexcubeFieldTable: DndHOC(ReduxHOC(FlexcubeFieldTable)),
}
```

| 能力             | 路由                    | 页面组件                 | 一句话职责                                           |
| -------------- | --------------------- | -------------------- | ----------------------------------------------- |
| **元素库**        | `/flexcube`           | `FlexLibrary`        | 元素/模板池管理：列表、权限、轨道、导入导出等（大量 `module.service`）    |
| **画布（预设模板搭建）** | `/flexCanvas`         | `FlexCanvas`         | 在「灵活画布」里搭模板：挂 `FlexCubeModule`、右侧属性区，并复用通用搭建侧能力 |
| **字段表**        | `/flexcubeFieldTable` | `FlexcubeFieldTable` | 元素字段维度的 **表格管理**（`elementFieldService` 等）       |

补充：还有 **`/flexElement` → `FlexElement`**，同属 Flexcube 场景，偏「单元素」维护入口（路由同样在 `module.scene` 里导出）。

---

## 2. `BaseApp.jsx` 里 `FlexCubeH5.overrideConfig` 在干什么

```28:34:src/client/components/App/BaseApp.jsx
// FLEXTAG 灵活化H5元素库组件初始化 请确保在模板渲染前调用该方法
try {
    FlexCubeH5.overrideConfig({
        agent: 'pc', // 默认 h5
        defaultDeviceWidth: 375 // 默认 375，可以理解为画布的尺寸
    })
} catch (e) {}
```

**面试可这样说：**

- **`agent: 'pc'`**：覆盖 `@jmfe/flexcube` 默认的 H5 模式，让包内用 **PC 侧组件映射**（如代码里常见的 `ElementMapForPc`），和无线预览/编辑预期一致。
- **`defaultDeviceWidth: 375`**：约定「逻辑视口宽度」，灵活画布里预览、尺寸换算多以此为基准（注释也写明「画布尺寸」）。

注意：这是 **全局一次性的包级配置**，要在页面渲染前执行，所以放在 `BaseApp`。

---

## 3. `modules/Flexcube` 怎么「入口 → config → Elements」下钻

建议固定这条阅读顺序（和体量匹配）：

1. **`module.scene.js`**  
   - 看谁接了 **`Editor` 场景的全量 props**（见下节），谁只是全局 loading/feedback。
2. **`components/FlexCanvas/index.jsx`**  
   - 上半部分 import 已经暴露血缘：`FlexCubeModule`、`GeneralPropPane`（`Feature/Editor/PropPane`）、`module.service` / `module.constant`。
3. **`components/FlexCubeModule`**（旧）与 **`FlexCubeModuleNew`**  
   - **画布编辑壳**：菜单 / 表单 / 画布 / 元素树等；**`Elements/`** 下是各布局与内置元素（含 `@jmfe/flexcube` 预览）。
4. **`config/`**  
   - **`flexcubeSection`**：表单分组、段落配置入口；**`flexcubeFields`**：字段片段；**`flexcubeMode`** 等：模式与素材/校验策略。
5. **`module.constant.js`**  
   - 布局类型枚举、`FLEXCUBE_CANVAS`、`getFlexcubeH5` 等与类型/布局相关的「字典」。
6. **`module.service.js`**（按需搜方法）  
   - 元素池、模板、样式、字段等 **HTTP 封装**，三类页面都会打到这儿。

---

## 4. 与通用 Editor 共用哪些基建？哪些是 Flex 专有？

### 共用（主仓 + Editor 体系）

- **同一套 Redux Store**：`FlexCanvas` 通过 `BabelModule.registerStateToProps(..., 'Editor')` 接入与 `EditorScene` 一致的 **Editor 维度数据**（和无线搭建共用一批 selector / dispatch 注入模式）。

```61:64:src/client/babel-module/src/modules/Flexcube/module.scene.js
const FlexCanvas = connect(
    BabelModule.registerStateToProps(mapStateToProps, 'Editor'),
    BabelModule.registerDispatchToProps(mapDispatchToProps, 'Editor')
)(FlexCanvasPage)
```

- **`EditorScene` / `connectParams`**：`module.scene` 里 `mapStateToProps` / `mapDispatchToProps` 来自 `Scene/EditorScene`，与 `Page/Editor` 同源扩展方式。
- **通用属性面板**：`FlexCanvas` 直接引用 **`Feature/Editor/PropPane`**（`GeneralPropPane`），属于「搭建侧属性区」复用。
- **全局反馈与 Loading**：`GLOBAL.SET__FEEDBACK`、`EDITOR.SET__LOADING` 在 `flex_mapDispatchToProps` 里给 **FlexLibrary / FlexcubeFieldTable** 等用。
- **Sagas**：Flexcube **业务很重的一块在主仓 `sagas/Editor/`**（如 `init.js`、`viewInstance.js` 里大量 flexcube 相关逻辑），不是只在 `modules/Flexcube` 里闭环。

### Flex 专有（或主要落在 Flexcube 模块内）

- **三个独立路由页**：`FlexLibrary` / `FlexCanvas` / `FlexcubeFieldTable`（+ `FlexElement`）及 **`module.service` / `config` / `FlexCubeModule*`** 目录下的 UI 与协议转换。
- **`@jmfe/flexcube` 包**：渲染层元素映射、`overrideConfig`、`getFlexcubeH5` 等与 **包版本强绑定** 的逻辑。
- **注意**：`reduxDeclare.js` 里 **`FlexcubeRedux` 整段被注释掉**，即 **Flexcube 未通过 `ReduxImport` 注册独立 reducer 模块**；`module.reducer` 几乎是空壳，`module.saga` 里的 `FETCH__MODULE_DATA` 若不另处挂载，也不会进入根 saga。实际状态更多落在 **主仓 editor reducer + Editor sagas + 页面本地 state + 接口数据**。

```8:15:src/client/babel-module/scripts/reduxDeclare.js
// import { FlexcubeRedux } from '../src/modules/Flexcube/declare'

export const reduxDeclare = {
    TemplateListRedux,
    BITDRedux,
    BlockConfigRedux,
    // FlexcubeRedux,
}
```

面试时你可以总结成一句：**「Flexcube 的页面与组件都在子模块，但数据主线往往是挂在 Editor 那套 store/sagas 上；子模块自己的 Redux 注册目前是关闭的。」**

---

## 5. 建议你产的「一周产出物」（对应你列的目标）

1. **一页表**：三个 URL → 首屏组件 → 主要调用的 `module.service` 方法（各写 3 条即可）。  
2. **一张图**：`FlexCanvas` 从 `FlexCubeModule` 到 `PropPane` 到保存/拉数，和 `/editor` 共用哪些 selector（对照 `EditorScene` 里出现的 `getFlexcubeGroup` 等）。  
3. **三个口述题**：  
   - `overrideConfig` 两个字段的含义与副作用；  
   - 为什么 FlexCanvas 用 `'Editor'` 场景 connect；  
   - `FlexcubeRedux` 未注册时，flexcube 状态主要来自哪里（editor saga / global / 本地 state）。

如果你希望下一步更「可落地」，我可以按 **`FlexCanvas/index.jsx` 里第一条用户操作**（例如打开模板或选中楼层）帮你列一条 **从组件到 saga 的调用栈线索**（文件级，仍控制在十几步以内）。