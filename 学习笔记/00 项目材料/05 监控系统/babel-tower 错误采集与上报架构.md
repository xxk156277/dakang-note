> 本文描述通天塔搭建器前端（`babel-tower`）的**错误采集、上报、告警**完整架构。

>

> 相关文档：

> -   HTTP 请求链路与 `checkCode` / `checkSubCode` 细节：[`http-request-interceptor-architecture.md`](./http-request-interceptor-architecture.md)

> -   `@jmfe/js-agent` 官方说明：`node_modules/@jmfe/js-agent/README.md`

> -   烛龙（DRA）平台：http://dra.jd.com/platform/all-dra/h5/overview

> -   异常码配置：http://dra.jd.com/platform/globalConfiguration/h5ErrorCodeConfig

---

## 1. 设计目标与边界

### 1.1 项目边界

- **监控对象**：搭建器运营后台（`/editor`、`/editorWQ`、`/editorPC` 等），**不是**被搭建出来的活动页运行时。

- **部署形态**：纯静态 SPA，无 Node SSR；监控完全在浏览器端完成。

- **业务标识**：烛龙 `flag = 3`（通天塔可视化专用）。

### 1.2 要解决的问题

| 问题类型 | 典型场景 | 期望 |

|---------|---------|------|

| 未捕获 JS 异常 | 回调 throw、全局错误 | 自动采集 → 烛龙聚合 |

| React 渲染崩溃 | 配置面板组件 throw | 隔离 UI + 上报上下文（楼层、活动） |

| 接口业务异常 | `code` / `subCode` 非预期 | 结构化上报，区分噪音 |

| 可预期业务错误 | 登录过期、网络差 | **不上报**或仅提示用户 |

| 严重线上问题 | 面板白屏、保存失败 | 烛龙 + 咚咚/邮件 + 截图 |

### 1.3 三层输出（核心架构）

本项目**不是**单一 SDK 搞定一切，而是三条并行通道：

```mermaid

flowchart LR

subgraph capture [采集层]

A[JSAgent 自动/手动]

B[ErrorBoundary / Saga catch]

C[checkCode / checkSubCode]

end



subgraph platform [平台层]

D["烛龙 DRA<br/>h5speed.m.jd.com/v3/exception"]

E["埋点 PCBabelDC<br/>errorCollection"]

end



subgraph alert [告警层]

F["notifyError<br/>咚咚 + 邮件 + 截图"]

G["rrweb 停止录制"]

end



A --> D

B --> D

C --> D

A --> E

B --> E

C --> E

B --> F

C --> F

F --> G

```

| 通道 | 技术 | 用途 |

|------|------|------|

| **结构化异常平台** | `@jmfe/js-agent` → 烛龙 | 聚合、检索、异常码统计、趋势 |

| **业务埋点** | `createCustomPoint('PCBabelDC', 'errorCollection')` | 与通天塔其他埋点体系统计 |

| **即时告警** | `notifyError` → `sendMessageService` | 运营/研发即时感知，带截图与 configData |

---

## 2. 架构总图

```mermaid

flowchart TB

subgraph init [应用启动]

APP["App/index.jsx<br/>BABEL_SERVER=online 时 JSAgent.init"]

end



subgraph auto [SDK 自动捕获]

ONERR[window.onerror]

WRAP[setTimeout / addEventListener 包装]

RES[资源加载 error 事件]

ONERR --> RE750[reportException errCode=750]

WRAP --> RE750

RES --> RRES[report 资源错误]

end



subgraph react [React 层]

EB[ErrorBoundary.componentDidCatch]

EBD[ErrorBoundaryDrawer]

EB --> R752["report(4, 752/751)"]

EBD --> R752

end



subgraph http [HTTP 响应层]

CC[checkCode]

CSC[checkSubCode]

DCR[doCodeErrorReport]

CC --> R250["report business 250"]

CC --> DCR

CSC --> R251["report business 251"]

DCR --> R2["report net 2"]

end



subgraph saga [Saga / 业务层]

CATCH[try/catch in saga]

BER[babelErrorRefinery]

MANUAL[散点 JSAgent.report]

CATCH --> BER

BER --> R751["report(4, 751) 过滤后"]

MANUAL --> R752b["report 751/752"]

end



subgraph send [统一发送]

SEND["_send: 去重 + 采样 + Base64 POST"]

EP["//h5speed.m.jd.com/v3/exception"]

SEND --> EP

end



APP --> auto

RE750 --> SEND

RRES --> SEND

R752 --> SEND

R250 --> SEND

R251 --> SEND

R2 --> SEND

R751 --> SEND

R752b --> SEND



R752 --> NOTIFY[notifyError]

R752b --> NOTIFY

DCR --> NOTIFY

```

---

## 3. 各模块职责详解

### 3.1 `@jmfe/js-agent`（v2.8.0）— 核心采集 SDK

**包路径**：`package.json` → `@jmfe/js-agent: 2.8.0`

**职责**：

1. **初始化监控**（`JSAgent.init`）

2. **自动捕获**未处理异常与部分资源错误

3. **手动上报**（`JSAgent.report` / `reportException`）

4. **统一发送**到烛龙接入点

#### 3.1.1 初始化

**位置**：`src/client/components/App/index.jsx`

```javascript
if (process.env.BABEL_SERVER === "online") {
	JSAgent.init({
		flag: 3, // 通天塔 flagId

		rate: 1, // 上报率 100%
	});
}
```

| 配置项 | 本项目值 | 说明 |

|--------|---------|------|

| `flag` | `3` | 烛龙业务隔离标识 |

| `rate` | `1` | 全量上报（非采样丢弃） |

| `autoReport` | 默认 `true` | 开启 API 劫持与 onerror |

| `endpoint` | 默认 `//h5speed.m.jd.com/v3/exception` | 未在项目内覆盖 |

**环境差异**：

| 环境 | `JSAgent.init` | 自动捕获 |

|------|----------------|----------|

| 生产 `BABEL_SERVER=online` | ✅ | ✅ |

| beta / 本地 dev | ❌ | ❌ |

本地开发时，手写的 `JSAgent.report` 仍可能执行，但无全局劫持；`notifyError` 在 `NODE_ENV=development` 时直接 return。

#### 3.1.2 自动捕获机制（`_wrapBuiltIns`）

`init` 后 SDK 对浏览器 API 做 monkey-patch：

| 劫持对象 | 捕获内容 |

|---------|---------|

| `window.onerror` | 全局未捕获同步错误 |

| `addEventListener` / `removeEventListener` | DOM 事件回调内 throw |

| `setTimeout` / `setInterval` | 定时器回调内 throw |

| `requestAnimationFrame` | 动画帧回调内 throw |

| `window.addEventListener('error', true)` | `<script>` / `<link>` 加载失败 |

自动捕获走 `reportException`：

- `errType = 4`（代码异常）

- `errCode = 750`（SDK 默认码）

- 附带 stack、行列号、文件 URL

**过滤与去重**：

- 内置忽略：`Script error`、部分跨域噪音正则

- `ignoreErrors` / `ignoreUrls` 可配置（项目未自定义）

- `_send` 前：相同 JSON payload 不重复上报

- `rate` 采样：本项目为 1，等价全量

#### 3.1.3 手动上报 API

```javascript

JSAgent.report(errType, errCode, errMsg, extra, errLevel?)

```

| 参数 | 类型 | 说明 |

|------|------|------|

| `errType` | Number | 异常大类，见下表 |

| `errCode` | Number | 烛龙平台配置的异常码 |

| `errMsg` | String | 人类可读描述 |

| `extra` | Any | 额外上下文（项目内多为 `JSON.stringify(...)`） |

| `errLevel` | Number | 严重等级，默认 `4` |

**`EXCEPTION_TYPE` 枚举**：

| 值 | 常量 | 含义 | 本项目典型场景 |

|----|------|------|----------------|

| 1 | `net` | 网络错误 | `doCodeErrorReport` |

| 2 | `business` | 业务异常 | 接口 code/subCode、元素遮挡业务告警 |

| 3 | `others` | 其他 | 较少使用 |

| 4 | `code` | 代码异常 | ErrorBoundary、Saga、楼层解析 |

#### 3.1.4 上报 payload 与发送

`_send` 合并的公共字段：

| 字段 | 来源 |

|------|------|

| `flag` | init 配置 |

| `rts` | 时间戳 |

| `libVer` | SDK 版本 |

| `url` | 当前页 URL（去掉 query） |

| `title` | `document.title` |

| `userTraceDom` / `userTraceEvent` / `userTraceTs` | 用户行为轨迹 |

| `network` | 网络状态探测 |

| `errType` / `errCode` / `errMsg` / `extraData` | 业务传入 |

| `reType` | `1` 自动 / `2` 手动 |

发送方式：`Base64(JSON.stringify(params))` POST 到 `endpoint`。

---

### 3.2 `ErrorBoundary` — React 渲染错误隔离

**位置**：

- `src/client/components/Shared/ErrorBoundary/index.jsx`（主实现）

- `src/client/pages/Editor/Drawer/view/components/ErrorBoundaryDrawer/index.tsx`（Drawer 场景）

**职责**：

1. `componentDidCatch` 捕获子树渲染期错误

2. 展示 fallback UI（`errorTip`）

3. 有条件上报烛龙 + 埋点 + 告警

**挂载范围**（部分）：

- Editor 右侧配置面板（每个楼层 `ErrorBoundary` + `errorData=rawData`）

- FlexCanvas 配置区

- AI 相关组件（ActionBar、AIColorBtn 等）

- PageConfig、EditorDemo 等

**上报逻辑**：

```javascript

if (doReport) { // doReport = errorData 非空

JSAgent.report(4, 752, errorData.title || 'PANE_ERROR', JSON.stringify({

error, activityId, pageId

}))

createCustomPoint('PCBabelDC', 'errorCollection')

notifyError({ errorType: '4', ... }) // 含截图、堆栈、rawData

}

```

| 场景 | errCode | errMsg |

|------|---------|--------|

| 一般面板错误 | 752 | `PANE_ERROR` 或 `errorData.title` |

| Chunk 加载失败 | 751（Drawer 版已用变量 `code`） | `CHUNKLOADINGERROR` |

**注意**：经典 `ErrorBoundary` 实现中计算了 `code` 变量，但 `report` 第二参数仍写死 `752`；`ErrorBoundaryDrawer` 已正确使用 `code`。Chunk 失败在旧组件可能仍报 752。

**为何需要 ErrorBoundary**：React 16 渲染错误**不会**进入 `window.onerror`，必须组件层捕获。

---

### 3.3 HTTP 响应拦截 — `checkCode` / `checkSubCode`

**位置**：

- `src/client/services/base.js`（JS 主版本）

- `src/client/babelServices/base.ts`（TS 迁移版）

**挂载方式**：各 `*Service.js` 显式链式调用，**非全局 axios interceptor**：

```javascript
return post(buildUrl("/service/xxx"), { data: processRequestData({ body }) })
	.then(checkCode)

	.then(checkSubCode);
```

详见 [`http-request-interceptor-architecture.md`](./http-request-interceptor-architecture.md)。

#### 3.3.1 `checkCode` — 处理 `response.code`

| `code` | 用户提示 | 烛龙上报 |

|--------|---------|---------|

| `'0'` | 正常 | 无 |

| `'2'` | 接口不存在 | `report(business, 250)` + 埋点 |

| `'3'` | 跳转登录 | 无（预期内） |

| `'5'` | Messages 提示 | 无 |

| `'3-99'` | 登录过期 | `doCodeErrorReport` → `report(net, 2)` |

| **default** | API 异常 | `doCodeErrorReport` |

#### 3.3.2 `doCodeErrorReport`

**触发**：非 0 code 的接口异常（除已单独处理的 case）。

**行为**：

1. `JSAgent.report(net, 2, "code:... subCode:... returnMsg:... url:...")`

2. `createCustomPoint('PCBabelDC', 'errorCollection')`

3. 若 `returnMsg` 在 `notifyMessage` 白名单 → `notifyError`（保存类严重异常）

**extra 入参策略**（防 payload 过大导致上报失败）：

| 条件 | extra 内容 |

|------|-----------|

| 接口在 `interfaceParamWhiteList` | 完整请求 body（已含 activityId/pageId） |

| 其他接口 | 仅 `activityId`、`pageId` |

白名单接口示例：`queryShopField`、`updateTemplateFloorRank`、`queryActivityAndPageService` 等。

#### 3.3.3 `checkSubCode` — 处理 `response.subCode`

登录类 subCode（`3-00` ~ `3-05`）→ 抛 `BabelError`，**不上报**。

**default 分支**（可继续的业务 subCode）：

- 若 subCode 在 `subcodeObj` 且接口不在 `excludeList`：

- `JSAgent.report(business, 251, ...)`

- `createCustomPoint`

- **仍 return response**（不 throw，业务可继续）

`subcodeObj` 示例：`'-1'` 接口异常、`'99-1'` 参数不正确、`'0-01'` 接口上锁等。

#### 3.3.4 HTTP 层网络错误（`checkStatus`）

**位置**：`@jmfe/babel-utils/lib/purityFiles/api.js`

HTTP 非 2xx → 抛 `BabelError(NETWORK_ERROR)`，**不在此层直接 JSAgent.report**。

后续 Saga `catch` → `babelErrorRefinery` → `NETWORK_ERROR` 在过滤列表中 → **不上报烛龙**。

---

### 3.4 `babelErrorRefinery` — Saga 错误精炼与选择性上报

**位置**：`src/client/services/babelErrorService.js`

**调用方**：大量 Saga / 组件的 `catch` 块（`sagas/Editor/*`、`babelSagas/*`、`babel-module` 等）。

**职责**：

1. 根据 `BabelError.type` 选择 UI 反馈策略（toast、跳转登录、notification）

2. **选择性**上报未知类型异常

3. 过滤常见、可预期错误，避免烛龙噪音

**上报条件**：

```javascript
if (type && !filterReportArr.includes(type)) {
	JSAgent.report(
		4,
		751,
		`${type}`,
		JSON.stringify({ error, activityId, pageId })
	);

	createCustomPoint("PCBabelDC", "errorCollection");
}
```

**不上报的类型（`filterReportArr`）**：

| `ErrorType` | 原因 |

|-------------|------|

| `NOT_LOGIN` | 登录过期，用户自助解决 |

| `SERVICE_ERROR` | 业务提示类，量大 |

| `NETWORK_ERROR` | 网络环境问题 |

| `API_ERROR` | 已在 checkCode 层上报 |

**策略表（`exceptionStrategy`）**：覆盖 `LOGIN_ERROR`、`TIMEOUT`、`SCRIPT_LOAD_ERROR`、`API_NOT_EXIST`、`UNKNOWN`、`SITE_MISMATCH`（静默）等。

---

### 3.5 `parseViewInstance` — 楼层数据解析失败

**位置**：`src/client/services/common.js` / `babelServices/common.ts`

**场景**：`afterFetch` 等阶段解析楼层实例 throw。

```javascript

JSAgent.report(4, 752, 'INSTANCE_SERVICE_ERROR', errorInfo)

createCustomPoint('PCBabelDC', 'errorCollection')

notifyError({ errorType: '4', errorName: '楼层解析出错', rawDataString: ... })

```

返回 `error_floor` 占位模板，避免整页崩溃。

---

### 3.6 散点手动上报

业务开发者预判的异常路径，不依赖 SDK 自动捕获：

| 位置 | errType | errCode | 场景 |

|------|---------|---------|------|

| `babelComponents/Shared/BIcon/index.tsx` | 4 | 751 | 新图标库无匹配，降级旧图标（5s 防抖） |

| `babel-module/.../fcOverlap.ts` | 2 / 4 | 751 | Flexcube 元素遮挡、检测函数异常 |

| `utils/lazyFetchStorage/getFcPriceFieldsItem.ts` | 4 | 751 | 懒加载价格字段失败 |

---

### 3.7 `createCustomPoint` — 业务埋点通道

**来源**：`@jmfe/babel-utils` → `functionCreateCustomPoint`

**本项目统一用法**：

```javascript
createCustomPoint("PCBabelDC", "errorCollection");
```

**职责**：与通天塔埋点体系（`window.log` / 内部埋点平台）联动，用于**错误次数统计**，不替代烛龙明细检索。

与性能埋点（如 `point20`~`point28`，见 `docs/report.md`）是不同维度。

---

### 3.8 `notifyError` — 即时告警通道

**位置**：`src/client/utils/errorNotify.js`（`babelUtils/errorNotify.ts` 同步）

**职责**：严重异常的人工告警，**不参与**烛龙聚合逻辑。

**流程**：

1. `NODE_ENV === 'development'` → 直接 return

2. 若开启 rrweb 灰度 → 停止录制

3. 组装告警字段：ERP、时间、浏览器、活动/页面 id、堆栈、URL

4. `getScreenShot(domName)` → 上传截图 URL

5. `sendMessageService({ jmeMessage, businessId: 'babel' })` → **咚咚（京 me）**

6. 若有 `rawDataString` / `viewInstanceString` → 再发**邮件**（含精简后的 configData）

**触发场景**（部分）：

- ErrorBoundary 面板崩溃

- 楼层解析失败

- 特定保存接口 `returnMsg`（`notifyMessage` 白名单）

- Flexcube 相关手动调用

- Preview 预览异常

---

### 3.9 请求公共参数注入（与上报上下文相关）

**位置**：`@jmfe/babel-utils/lib/purityFiles/services.js`

`extendDataForActivity` 从 URL 注入 `activityId`、`pageId`、`platform` 等到**接口 body**，使：

- 接口异常上报的 extra 能关联活动/页面

- 与搭建器「端 × 站点」维度一致

这不是错误采集本身，但决定了烛龙上能否按活动检索。

---

## 4. 异常码（errCode）速查

| errCode | errType | 含义 | 主要来源 |

|---------|---------|------|---------|

| 750 | 4 | SDK 自动捕获的未处理 JS 异常 | `reportException` |

| 2 | 1 | 接口返回 code 异常 | `doCodeErrorReport` |

| 250 | 2 | `code === '2'`（接口不存在等） | `checkCode` |

| 251 | 2 | 特定 subCode 业务失败 | `checkSubCode` default |

| 751 | 2 / 4 | 通用业务/代码异常 | `babelErrorRefinery`、BIcon、fcOverlap、chunk 加载 |

| 752 | 4 | 面板错误、楼层解析失败 | ErrorBoundary、`INSTANCE_SERVICE_ERROR` |

异常码在烛龙平台配置与权限管理，代码注释指向联系人 liuyuwei8。

---

## 5. 端到端示例

### 5.1 配置面板组件 throw

```

用户操作 → 子组件 render throw

→ ErrorBoundary.componentDidCatch

→ JSAgent.report(4, 752, 'PANE_ERROR', { error, activityId, pageId })

→ createCustomPoint('PCBabelDC', 'errorCollection')

→ notifyError（截图 + 咚咚 + 邮件）

→ _send → 烛龙

```

### 5.2 保存接口 code 异常

```

post(...).then(checkCode).then(checkSubCode)

→ checkCode default → doCodeErrorReport

→ JSAgent.report(1, 2, "code:... url:...")

→ createCustomPoint

→ throw BabelError(API_ERROR)

→ Saga catch → babelErrorRefinery → API_ERROR 在过滤列表 → 不再 report

```

### 5.2 Saga 未知错误

```

yield call(xxx) throw 非 BabelError

→ catch → babelErrorRefinery

→ type 不在 filterReportArr

→ JSAgent.report(4, 751, type, ...)

→ createCustomPoint

→ exceptionStrategy[UNKNOWN] → 用户 toast

```

### 5.4 未捕获 setTimeout 内错误（仅生产）

```

setTimeout(() => { throw new Error('x') })

→ SDK 包装后的回调 catch

→ reportException → errCode 750

→ _send → 烛龙

→ 无 notifyError（未走业务告警链）

```

---

## 6. 覆盖盲区与已知限制

| 场景 | 是否上报 | 说明 |

|------|---------|------|

| 本地 dev 未 init | 自动捕获 ❌ | 手写 report 可能仍发出 |

| React 错误且无 ErrorBoundary | ❌ | 可能导致整树卸载，不进 onerror |

| Promise reject 未 catch | 视 SDK | 2.8.0 主路径是 onerror + 定时器/事件包装 |

| 登录过期 / 网络错误 | 故意 ❌ | `babelErrorRefinery` / checkCode 过滤 |

| 被 catch 且未调 report | ❌ | 仅 console |

| 接口未挂 checkCode | 可能 ❌ | 依赖各 service 显式链式调用 |

| extra 过大 | 上报失败 | 故接口 body 仅白名单上报 |

| ErrorBoundary chunk 码 | 可能不准 | 经典组件写死 752 |

---

## 7. 与主流前端监控方案对比

### 7.1 对比对象

| 方案 | 类型 | 典型用户 |

|------|------|---------|

| **本项目（烛龙 + js-agent）** | 京东内部 H5 异常平台 | 京东系前端 |

| **Sentry** | 开源 / SaaS，行业事实标准 | 全球互联网公司 |

| **Datadog RUM + Error Tracking** | 全栈可观测 SaaS | 中大型工程团队 |

| **阿里 ARMS 前端监控** | 国内云厂商 RUM | 阿里云用户 |

| **Fundebug** | 国内 SaaS 前端监控 | 中小团队 |

| **Bugsnag** | 商业错误监控 | 移动端 + Web |

### 7.2 能力维度对比

| 维度 | babel-tower（烛龙+js-agent） | Sentry | Datadog RUM | 阿里 ARMS | Fundebug |

|------|------------------------------|--------|-------------|-----------|----------|

| **自动 JS 异常捕获** | ✅ onerror + 定时器/事件包装 | ✅ + unhandledrejection 完善 | ✅ | ✅ | ✅ |

| **React Error Boundary** | ✅ 自研组件，手动包裹 | ✅ 官方 `@sentry/react` | ✅ | ✅ | ✅ |

| **Source Map 反解** | 依赖烛龙平台能力（非 SDK 内显式） | ✅ 上传 release + 行号反解 | ✅ | ✅ | ✅ |

| **Session Replay** | rrweb 灰度（异常时 stop，非完整 replay 平台） | ✅ 官方 Replay | ✅ | 部分 | 部分 |

| **Breadcrumbs 用户轨迹** | SDK 内 `userTraceDom/Event/Ts` | ✅ 丰富面包屑 API | ✅ | ✅ | ✅ |

| **API/网络监控** | 业务层 `checkCode` 手动，非 fetch 全局劫持 | ✅ 自动 fetch/xhr 面包屑 | ✅ 自动 | ✅ 自动 | ✅ 自动 |

| **业务错误码上报** | ✅ 强（250/251/751/752 体系） | ✅ `captureMessage` | ✅ custom event | ✅ | ✅ |

| **告警渠道** | 咚咚 + 邮件 + 截图（`notifyError`） | Email/Slack/PagerDuty 等 | 全栈告警 | 钉钉等 | 钉钉/邮件等 |

| **采样率** | `rate` 配置（本项目=1） | ✅ 灵活 | ✅ | ✅ | ✅ |

| **去重** | 相同 payload 去重 | ✅ fingerprint | ✅ | ✅ | ✅ |

| **环境隔离** | `flag=3` + 烛龙项目 | `environment` + `DSN` | `service` + `env` | `pid` | `apikey` |

| **私有化 / 合规** | 京东内网基础设施 | Self-host 可选 | SaaS 为主 | 阿里云 | SaaS |

| **与埋点体系融合** | `createCustomPoint` 双写 | 需自行集成 | 需自行集成 | 与日志服务集成 | 较弱 |

### 7.3 架构哲学差异

**babel-tower：分层显式 + 双（三）通道**

```

采集（JSAgent）→ 平台（烛龙）→ 可选告警（notifyError）→ 可选埋点（createCustomPoint）

```

- **优点**：业务错误码与搭建器域模型深度结合（楼层、活动、模板来源）；可预期错误过滤精细；告警可带 configData 与截图。

- **缺点**：依赖各 service 显式 `checkCode`；React 覆盖依赖人工包 ErrorBoundary；无统一 fetch 自动监控；本地 dev 与生产行为不一致。

**Sentry 等主流：SDK 中心化 + 平台一体化**

```

单一 SDK init → 自动劫持全局 API → 统一 ingest → 平台（检索、反解、告警、Replay）

```

- **优点**：接入后覆盖广；Source Map、Release、Issue 分组成熟；生态与文档丰富；unhandledrejection 等待完善。

- **缺点**：业务 `code/subCode` 需额外封装；国内部署与合规需评估；与内部咚咚/烛龙体系需二次集成。

### 7.4 若迁移到主流方案的映射关系

| 现有能力 | Sentry 近似 API |

|---------|----------------|

| `JSAgent.init({ flag: 3 })` | `Sentry.init({ dsn, environment })` |

| `JSAgent.report(4, 751, msg, extra)` | `Sentry.captureMessage` 或 `captureException` + tags |

| `reportException` / onerror | 自动，无需配置 |

| `ErrorBoundary` | `Sentry.ErrorBoundary` |

| `checkCode` 上报 | `beforeSend` 过滤 + 自定义 `captureMessage` |

| `notifyError` | Sentry Alert + 外部 webhook（需自建咚咚桥） |

| `createCustomPoint` | 保留，与 Sentry 并行双写 |

### 7.5 本项目相对主流方案的独特点

1. **三通道并行**：烛龙（聚合）+ 埋点（统计）+ 咚咚（即时）分工明确，主流方案通常一个平台完成聚合与告警。

2. **接口异常在响应解析层上报**：而非网络层，能拿到 `code/subCode/returnMsg`，与 HTTP 200 业务失败场景匹配（通天塔接口惯例）。

3. **告警携带业务快照**：`notifyError` 可邮件附带精简 `configData` / `viewInstance`，对搭建器调试价值高；主流方案需 Replay 或自定义 context 达到类似效果。

4. **强过滤策略**：登录、网络、API_ERROR 不上报，降低烛龙噪音；Sentry 需靠 `ignoreErrors` / `beforeSend` 自行实现同等粒度。

---

## 8. 源码索引

| 模块 | 路径 |

|------|------|

| SDK 初始化 | `src/client/components/App/index.jsx` |

| SDK 实现 | `node_modules/@jmfe/js-agent/dist/js-agent.common.js` |

| React 错误边界 | `src/client/components/Shared/ErrorBoundary/index.jsx` |

| Drawer 错误边界 | `src/client/pages/Editor/Drawer/view/components/ErrorBoundaryDrawer/index.tsx` |

| 接口 code/subCode | `src/client/services/base.js`、`src/client/babelServices/base.ts` |

| Saga 错误精炼 | `src/client/services/babelErrorService.js` |

| 楼层解析失败 | `src/client/services/common.js` |

| 告警通知 | `src/client/utils/errorNotify.js` |

| 请求公共参数 | `node_modules/@jmfe/babel-utils/lib/purityFiles/services.js` |

| HTTP 传输层 | `node_modules/@jmfe/babel-utils/lib/purityFiles/api.js` |

| HTTP 架构文档 | `docs/http-request-interceptor-architecture.md` |

---

## 9. 运维与排查指引

1. **烛龙检索**：http://dra.jd.com/platform/all-dra/h5/overview ，筛选 `flag = 3`（通天塔）。

2. **按类型**：`errType = 4` 代码异常；`2` 业务异常；`1` 网络类。

3. **按码**：751 通用 / 752 面板与解析 / 250/251 接口 / 750 自动捕获。

4. **关联活动**：查看 `extraData` 中 `activityId`、`pageId`（ErrorBoundary、babelErrorRefinery 会写入）。

5. **即时告警**：查咚咚「通天塔可视化异常告警」与邮件 `businessId: babel`。

6. **异常码定义**：http://dra.jd.com/platform/globalConfiguration/h5ErrorCodeConfig

---

## 10. 修订记录

| 日期 | 说明 |

|------|------|

| 2026-06-21 | 初版：整理错误采集上报全链路，补充与主流监控对比 |
Ï
