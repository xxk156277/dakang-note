
背景：

```
这是我们提供的能力：

1. 通天塔问答：`babel-support`，用于规则、功能、搭建、投放、发布等客服问答。
2. 模板搜索：`template-search`，支持按文字/图片找通天塔模板、商卡样式。
3. 文案优化：`text-optimize`，生成/优化标题、营销文案、Tab 标题。
4. 图片处理：`image-tools`，生图、改图、扩图、多图风格迁移、标题图、图片理解。
5. 页面操作：`order-tools`，读页面、选楼层、编辑/删除/移动/复制楼层、设楼层图、改模块 Tab、绑定素材组。
6. 商品/广告组生成：`generate-group`、`generate-advert-group`，偏后台/业务生成能力。
7. 页面生成/大纲：`page-generation`、`page-guide`、`write-ir`，负责生成大纲、页面、保存 IR。
8. NFS 前端 Skill：`change-images`、`style-migration`、`change-product-group`，偏前端复用页面图片、选品、Order、Workflow 等工具。

其中，生成页面生成和大纲是一个wolkflow，步骤是：

第一步：

引导用户输入标准prompt，提供节庆、色调、目标和商品品类，

第二部：

先生成大纲给用户进行粗调，比如楼层顺序、楼层标题、删减楼层，楼层类型等；粗调结束后，Agent执行page-generation，我理解是一段程序，负责楼层召回、数据组装、素材圈选、同时发布为三个灰度页面，将页面链接返回给前端展示，给用户选择；

第三部：

页面细节调整，用户通过对话，进行页面操作：`order-tools`等
```


## 意图和槽位定义

| 意图                          | 中文     | 示例               | 主要槽位         |
| --------------------------- | ------ | ---------------- | ------------ |
| `COLLECT_PAGE_REQUIREMENTS` | 整页生成需求 | “做一个粉色七夕母婴会场”    | 节庆、色调、目标、品类  |
| `EDIT_PAGE_GUIDE`           | 编辑页面   | “把爆款楼层移到第二个”     | 目标楼层、操作、目标位置 |
| `CONFIRM_PAGE_GUIDE`        | 生成页面   | “大纲没问题，生成页面”     | 当前大纲版本       |
| `SELECT_PAGE_CANDIDATE`     |        | “选第二个”           | 候选页面 ID      |
| `EDIT_FLOOR`                |        | “把 A、B 的背景换成这张图” | 楼层列表、字段、图片引用 |
| `OPTIMIZE_TEXT`             |        | “优化当前楼层标题”       | 目标、文本类型、风格要求 |
| `BABEL_QA`                  |        | “页面怎么发布？”        | 问题内容         |
|                             |        |                  |              |