# GitHub 低代码 / 零代码开源项目高赞 Issue 调研

> 数据快照：2026-07-20（Asia/Shanghai）  
> 数据源：GitHub 官方仓库 API、GitHub Issue Search API  
> “高赞”口径：Issue 的 GitHub reactions。`10+ reactions` 是全部表情反应总数；`20+ 👍`、`50+ 👍` 为 `+1` 单项数量。PR 已通过 `is:issue` 排除。

## 结论先行

如果目标是寻找“社区规模大，而且用户会通过 Issue 点赞表达需求”的低代码 / 零代码项目，优先级建议如下：

1. **NocoDB**：高互动 Issue 数量明显第一，适合调研零代码数据库、表格视图、Dashboard、权限与企业功能需求。
2. **Appsmith**：通用内部工具搭建器中，高赞 Issue 数量最突出；自定义组件是最典型的扩展性需求。
3. **Budibase**：总量不及前两者，但国际化等真实产品需求有稳定点赞。
4. **ToolJet / NocoBase**：Star 很高，但 GitHub Issue 点赞并不活跃，不能只凭 Star 判断用户需求沉淀质量。

Amplication 的高赞数据看起来很强，但最高赞 Issue 属于活动 / 竞赛内容，存在明显的数据偏置；Refine、Windmill 则分别偏开发框架和工作流平台，应作为邻近赛道对照，而不是直接混入零代码应用搭建主榜。

## 主榜：通用低代码 / 零代码平台

| 项目 | 定位 | Stars | Forks | open_issues_count* | 10+ reactions Issue | 20+ 👍 | 50+ 👍 | 最高赞 Issue |
|---|---|---:|---:|---:|---:|---:|---:|---|
| [NocoDB](https://github.com/nocodb/nocodb) | 零代码数据库 / Airtable 替代 | 64,131 | 4,938 | 678 | **76** | **24** | **8** | [Dashboard / 图表能力](https://github.com/nocodb/nocodb/issues/9223)，78 👍 |
| [Appsmith](https://github.com/appsmithorg/appsmith) | 内部工具、后台、Dashboard 搭建 | 40,416 | 4,674 | 4,477 | **48** | **18** | **1** | [Custom widget](https://github.com/appsmithorg/appsmith/issues/2033)，54 👍 |
| [Budibase](https://github.com/Budibase/budibase) | 表单、门户、审批、内部应用 | 28,136 | 2,180 | 240 | **24** | **4** | 0 | [界面国际化](https://github.com/Budibase/budibase/issues/3950)，36 👍 |
| [ToolJet](https://github.com/ToolJet/ToolJet) | 内部工具、业务应用、工作流 | 38,233 | 5,182 | 1,034 | 1 | 0 | 0 | [发布 ARM Docker 镜像](https://github.com/ToolJet/ToolJet/issues/7222)，14 👍 |
| [NocoBase](https://github.com/nocobase/nocobase) | 数据模型驱动的业务系统搭建 | 23,382 | 2,780 | 269 | 0 | 0 | 0 | 未发现 10+ reactions Issue |
| [Lowcoder](https://github.com/lowcoder-org/lowcoder) | Retool / Appsmith 类应用搭建 | 1,592 | 309 | 281 | 本轮额度内未完成 | — | — | 建议后续补采 |
| [Saltcorn](https://github.com/saltcorn/saltcorn) | 数据库驱动的零代码应用搭建 | 2,032 | 345 | 722 | 0 | 0 | 0 | 未发现 10+ reactions Issue |

\* GitHub 仓库 API 的 `open_issues_count` 同时包含开放 Issue 与开放 PR，只用于观察维护队列规模；高赞统计使用 `is:issue`，不包含 PR。

## 邻近赛道参考

| 项目 | 为什么单列 | Stars | 10+ reactions Issue | 20+ 👍 | 50+ 👍 | 最高赞 Issue / 注意点 |
|---|---|---:|---:|---:|---:|---|
| [Amplication](https://github.com/amplication/amplication) | 更偏后端代码生成 / AI 开发平台 | 16,018 | 29 | 6 | 4 | [Node.TLV autoTDD](https://github.com/amplication/amplication/issues/1932)，127 👍；活动类内容使数据失真 |
| [Refine](https://github.com/refinedev/refine) | React 低代码框架，面向开发者而非零代码用户 | 35,339 | 7 | 1 | 0 | [React Query v5 兼容](https://github.com/refinedev/refine/issues/5370)，24 👍 |
| [Windmill](https://github.com/windmill-labs/windmill) | 工作流、脚本与内部应用平台 | 17,193 | 3 | 1 | 0 | [致 Windmill 团队的公开信](https://github.com/windmill-labs/windmill/issues/5014)，26 👍；并非功能需求 |
| [Baserow](https://github.com/baserow/baserow) | 零代码数据库 / Airtable 替代 | 5,371 | 本轮额度内未完成 | — | — | 值得与 NocoDB 做产品对比，建议补采 |

## 怎么理解这些数据

- **NocoDB 最适合做需求池研究**：高赞 Issue 不只是个别爆款，而是多个阈值都领先，说明用户习惯通过 reactions 聚合需求。
- **Appsmith 最适合研究通用应用搭建器**：高赞主题集中在组件扩展、编辑器能力、数据源和开发体验，和前端低代码场景贴合。
- **Star 与 Issue 点赞并不线性相关**：ToolJet、NocoBase Star 很高，但 10+ reactions Issue 极少，可能与社区支持渠道、Issue 模板、需求迁移到论坛 / Discord 或维护策略有关。
- **不能只看最高赞 Issue**：Amplication 和 Windmill 的最高赞内容并非典型产品功能请求。应结合前 20 个高赞 Issue 的主题分布再做产品判断。
- **Issue 多也不等于项目更健康**：应继续补充关闭速度、中位首次响应时间、近 12 个月新增 / 关闭比、维护者参与度等指标。

## 可复核搜索链接

把仓库名替换到以下查询中即可刷新结果：

- `https://github.com/search?q=repo%3AOWNER%2FREPO+is%3Aissue+reactions%3A%3E%3D10&type=issues`
- 示例：[NocoDB 10+ reactions Issues](https://github.com/search?q=repo%3Anocodb%2Fnocodb+is%3Aissue+reactions%3A%3E%3D10&type=issues)
- 示例：[Appsmith 10+ reactions Issues](https://github.com/search?q=repo%3Aappsmithorg%2Fappsmith+is%3Aissue+reactions%3A%3E%3D10&type=issues)
- 示例：[Budibase 10+ reactions Issues](https://github.com/search?q=repo%3ABudibase%2Fbudibase+is%3Aissue+reactions%3A%3E%3D10&type=issues)

## 下一轮建议

若目的是做技术选型，下一轮重点比较 NocoDB、Appsmith、Budibase、NocoBase、ToolJet：

1. 抽取各项目 Top 20 高赞 Issue，按组件扩展、数据源、权限、协作、部署、性能、移动端分类。
2. 统计近 12 个月 Issue 首次响应时间、关闭率和高赞未解决需求比例。
3. 核查许可证与商业版边界，尤其是仓库 API 返回 `NOASSERTION` 的项目，不能据此直接断言无许可证。
4. 从前端视角比较技术栈、插件机制、自定义组件 SDK、状态管理、渲染器和二次开发成本。
