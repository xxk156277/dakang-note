###  如何判断，某件事情可以拆成一个专用Agent

1. 输入是否相同
2. 判断表示是否完全不同
3. 输出是不是完全不同


### DevFLow中

输入
Issue：标题、正文、labels、assignees、相似issue、团队成员画像
PR：标题、正文、changed files、diff、review comments、CI摘要
CI：workflow run、job、step、失败日志、最近更变线索

判断标准：
Issue：要不要进入开发
PR：能不能合并
CI：失败原因从哪里开始，要怎么修

输出：
Issue：输出分类、复杂度、优先级、候选人、负责人、checklist等；
PR：测试建议、合并建议、阻塞项；
CI：failure_type、first_error等

## 如何设计角色、专家Agent

> 从实际的研发动作反推输出合同，在根据合同决定Agent负责什么，最后再写Prompt和代码

### Prompt拆解

角色 - 你是谁，负责什么
输入
规则
输出
禁止操作

| Prompt | 要回答的问题   | 用法                                                   |
| :----- | :------- | ---------------------------------------------------- |
| 角色     | 你是谁、负责什么 | issue 分析 Agent<br>PR 审查 Agent<br>CI 排查 Agent         |
| 输入     | 你能看到那些材料 | issue + 上下文<br>PR+diff_chunks<br>workflow run + logs |
| 规则     | 按什么判断    | WHY、证据、不确定性、P1、P2、P3                                 |
| 输出     | 要交付的结构   |                                                      |
| 静止操作   | 不能做什么    |                                                      |
