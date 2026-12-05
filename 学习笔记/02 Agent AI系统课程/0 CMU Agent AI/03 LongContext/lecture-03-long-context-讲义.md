
### Context Management for Long-Context Agents｜长上下文智能体的上下文管理
![课程封面](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-01.jpg)

Context Management for Long-Context Agents. How agents keep working as their history grows. Graham Neubig, Language Technologies Institute, Carnegie Mellon University.

长上下文智能体的上下文管理：智能体如何在历史不断增长时继续工作。Graham Neubig，卡内基梅隆大学语言技术研究所。

本页介绍课程主题与讲者。

## Agent context growth｜智能体上下文增长
![智能体上下文增长](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-02.jpg)

Agent context growth.
智能体上下文增长。

本页开启上下文增长这一部分。

### Quadratic input from linear history growth｜线性历史增长带来的二次方输入量

![线性历史与累计输入量](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-03.jpg)

`inputₜ = fixed prefix + history before call t`

第 t 次调用的输入 = 固定前缀 + 调用前的历史。

Call 1: 6K, 6K cumulative. Call 2: 11K, 17K cumulative. Call 3: 16K, 33K cumulative. Call 4: 21K, 54K cumulative. Call 5: 26K, 80K cumulative.

第 1 次调用：输入 6K，累计 6K；第 2 次：输入 11K，累计 17K；第 3 次：输入 16K，累计 33K；第 4 次：输入 21K，累计 54K；第 5 次：输入 26K，累计 80K。

本页示例中，单次输入按固定增量增长，重复携带历史使累计输入增长更快。

### Agent prompt composition example｜智能体提示词构成示例

![智能体提示词构成](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-04.jpg)

System + tools: 23%; User: 9%; Reasoning: 9%; the chart also shows an unlabeled 2% segment; Tool calls: 20%; Tool results: 37%.

系统与工具：23%；用户：9%；推理：9%；图中另有未标明类别的 2% 区段；工具调用：20%；工具结果：37%。

77,922 mean tokens per session across 1,500 OpenHands sessions.

在 1,500 个 OpenHands 会话中，每个会话的平均 token 数为 77,922。

本页用会话样本展示提示词由多类内容组成，其中工具调用和工具结果占较大比例；2% 区段未标注，不能据图确定其类别。

### Two long-context challenges｜长上下文的两项挑战

![长上下文的容量与效率挑战](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-05.jpg)

Capacity. Can the model use the needed evidence? Architecture, position encoding, and training shape usable context; evaluation measures it.

容量：模型能否利用所需证据？架构、位置编码和训练决定可用上下文的表现；评估用于测量它。

Efficiency. Can the system afford to serve it? Attention, KV memory, caching, and compaction shape cost and latency.

效率：系统能否以可承受的代价提供服务？注意力、KV 内存、缓存与压缩影响成本和延迟。

本页把长上下文问题分为模型能否有效使用信息，以及系统能否高效处理信息。

## LLM inference｜大语言模型推理

### LLM inference｜大语言模型推理

![大语言模型推理章节](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-06.jpg)

LLM inference.

大语言模型推理。

本页开启推理与服务流程这一部分。

### Elements of the serving stack｜模型服务链路的组成

![模型服务链路](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-07.jpg)

Request: prompt + controls → Scheduler: queue · batch · route → Prefill: all prompt positions → Decode: one new position per step → Response: streamed tokens.

请求：提示词与控制参数 → 调度器：排队、批处理、路由 → 预填充：处理提示词中的所有位置 → 解码：每步处理一个新位置 → 响应：流式输出 token。

KV cache: persistent per-request state. Prefill writes it; decode reads and appends to it.

KV 缓存：每个请求持续维护的状态。预填充阶段写入；解码阶段读取并追加。

Source shown on slide: DistServe · Zhong et al., OSDI 2024.

幻灯片标注来源：DistServe，Zhong 等，OSDI 2024。

本页用一条请求到响应的链路说明调度、预填充、解码和 KV 缓存的关系。

### Inference phases｜推理阶段

![预填充与解码阶段](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-08.jpg)

1 · Prefill: process x₁, x₂, x₃, …, xₙ; create K,V state for prompt tokens. 2 · Decode: process y₁ with prompt KV. 3 · Decode: process y₂ with prompt + y₁ KV.

1 · 预填充：处理 x₁、x₂、x₃、……、xₙ，并为提示词 token 建立 K、V 状态。2 · 解码：利用提示词的 KV 状态处理 y₁。3 · 解码：利用提示词加 y₁ 的 KV 状态处理 y₂。

Prefill: compute-intensive; latency grows with prompt length. Decode: sequential and memory-bandwidth-intensive; one step per output token.

预填充：计算密集，延迟随提示词长度增长。解码：顺序执行且受内存带宽影响较大，每个输出 token 对应一步。

Source shown on slide: Prefill/decode execution model · DistServe, OSDI 2024.

幻灯片标注来源：预填充／解码执行模型，DistServe，OSDI 2024。

本页区分一次性处理输入的预填充与逐 token 生成的解码。

### Serving metrics｜服务指标

![TTFT 与 TPOT 时间线](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-09.jpg)

TTFT: arrival → first token. TPOT: gap between output tokens.

TTFT（首 token 时间）：从请求到达到首个 token 输出。TPOT（每输出 token 时间）：相邻输出 token 之间的间隔。

Throughput: completed tokens or requests ÷ wall-clock time. Cost: input + cached input + output token charges.

吞吐量：完成的 token 数或请求数 ÷ 实际经过时间。成本：输入 token、缓存命中输入 token 和输出 token 的费用。

Source shown on slide: TTFT and TPOT phase decomposition · DistServe, OSDI 2024.

幻灯片标注来源：TTFT 与 TPOT 阶段分解，DistServe，OSDI 2024。

本页给出延迟、吞吐量和费用的不同衡量方式。

### Refresher: attention｜回顾：注意力机制

![因果自注意力矩阵与公式](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-10.jpg)

Linear projections: `Q = XW_Q`, `K = XW_K`, `V = XW_V`.

线性投影：输入 X 分别经 W_Q、W_K、W_V 得到 Q、K、V。

Causal self-attention: `A = softmax((QKᵀ + M) / √dₖ)`, `O = AV`. The diagram marks visible history and masked future positions.

因果自注意力：`A = softmax((QKᵀ + M) / √dₖ)`，`O = AV`。图中标出可见历史与被遮蔽的未来位置。

Notation: `X ∈ ℝⁿˣᵈ` has token-state row `zₜ`; lowercase `qᵢ, kⱼ, vⱼ` denote rows of Q, K, V; `dₖ` is key width; `Mᵢⱼ = 0` for `j ≤ i` and `−∞` otherwise.

记号：`X ∈ ℝⁿˣᵈ`，其中 token 状态的第 t 行为 `zₜ`；小写 `qᵢ、kⱼ、vⱼ` 分别表示 Q、K、V 的行；`dₖ` 是 key 的宽度；当 `j ≤ i` 时 `Mᵢⱼ = 0`，否则为 `−∞`。

本页复习因果注意力的投影、打分、掩码和输出。

### Advertised vs. effective context｜标称上下文与有效上下文

![GPT-4 大海捞针评估图](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-11.jpg)

The embedded chart is titled “Asking GPT-4 To Do Fact Retrieval Across Context Lengths & Document Depth.” Its axes are “Context Length (# Tokens)” (1K–128K) and “Placed Fact Document Depth” (top to bottom of document); the color legend runs from 100% to 0% retrieval accuracy. Source shown on slide: GPT-4 needle-in-a-haystack evaluation · Kamradt, 2023.

嵌入图的标题是“让 GPT-4 在不同上下文长度和文档深度下检索事实”。横轴是“上下文长度（token 数）”（1K–128K），纵轴是“放置的事实在文档中的深度”（从文档顶部到底部）；颜色图例对应 100% 到 0% 的检索准确率。幻灯片标注来源：GPT-4 大海捞针评估，Kamradt，2023。

The chart's callout states: “GPT-4 retrieval accuracy started to degrade at large context lengths when the fact was placed between 10%–50% document depth.” Cell-level percentages are shown in the original image.

图中标注称：“当上下文长度较大，且事实放在文档深度 10%–50% 之间时，GPT-4 的检索准确率开始下降。”各单元格的百分比保留在原图中。

本页借不同长度、不同事实位置的检索结果，说明标称可容纳长度与实际使用效果需要分开考察。

## Architectures for long context｜长上下文架构

### Architectures for long context｜长上下文架构

![长上下文架构章节](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-12.jpg)

Architectures for long context.

长上下文架构。

本页开启长上下文架构这一部分。

### Standard attention is global｜标准注意力是全局的

![标准注意力的可见历史](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-13.jpg)

Typically, attention makes pairwise comparisons across the entire sequence. The diagram labels Keys, Queries, Visible history, and Future masked.

通常，注意力会在整个序列中做成对比较。图中标出 key、query、可见历史和被遮蔽的未来位置。

本页说明标准因果注意力可以访问先前全部位置。

### Local modeling｜局部建模

![局部计算复杂度](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-14.jpg)

Local computation only considers a constant subset of the other data. Pairwise-comparison cost: `O(n²) → O(wn)`.

局部计算只考虑其他数据中的一个固定规模子集。成对比较的成本：`O(n²) → O(wn)`。

`w` is the local window size; for constant `w`, work is linear in `n`.

`w` 是局部窗口大小；当 `w` 固定时，计算量随 `n` 线性增长。

本页指出固定窗口能降低计算量，同时限制单次局部计算的可见范围。

### Periodic global access in hybrid models｜混合模型中的周期性全局访问

![局部与全局层交替](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-15.jpg)

Local 1, Local 2, …, Local N: cheap state update. Global: retrieve from full history.

局部 1、局部 2、……、局部 N：低成本更新状态。全局：从完整历史中检索。

`N × local computation → 1 × global computation → repeat`.

`N 次局部计算 → 1 次全局计算 → 重复`。

本页展示以多次局部计算配合一次全局访问的混合模式。

### Long-context hybrid architectures｜长上下文混合架构

![不同模型的局部与全局计算表](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-16.jpg)

| Model | Local / stateful calculation | Global calculation | Local : global |
| --- | --- | --- | --- |
| Qwen3.8-Flash-Next | Gated DeltaNet | QSA sparse retrieval | 36 : 12 ≈ 3:1 |
| GLM-5.3-Flash | Kimi Delta Attention | DSA + IndexPool | 34 : 11 ≈ 3:1 |
| Kimi K3 | Kimi Delta Attention | dense Gated MLA | 69 : 24 ≈ 3:1 |
| Nemotron 3 Ultra | Mamba-2 | dense GQA | 48 : 12 = 4:1 |
| Inkling-Small | 512-token window | dense GQA | 35 : 7 = 5:1 |
| DeepSeek-V4-Pro-0813 | 128-token window branch | compressed sparse / dense | interleaved branches |

| 模型 | 局部／有状态计算 | 全局计算 | 局部：全局 |
| --- | --- | --- | --- |
| Qwen3.8-Flash-Next | Gated DeltaNet | QSA 稀疏检索 | 36 : 12 ≈ 3:1 |
| GLM-5.3-Flash | Kimi Delta Attention | DSA + IndexPool | 34 : 11 ≈ 3:1 |
| Kimi K3 | Kimi Delta Attention | 稠密 Gated MLA | 69 : 24 ≈ 3:1 |
| Nemotron 3 Ultra | Mamba-2 | 稠密 GQA | 48 : 12 = 4:1 |
| Inkling-Small | 512-token 窗口 | 稠密 GQA | 35 : 7 = 5:1 |
| DeepSeek-V4-Pro-0813 | 128-token 窗口分支 | 压缩稀疏／稠密计算 | 交错分支 |

Sources named on slide: Qwen, GLM, Kimi, Nemotron, Inkling, DeepSeek. These entries are slide claims; the linked sources were not checked here.

幻灯片列出的来源：Qwen、GLM、Kimi、Nemotron、Inkling、DeepSeek。表中内容是课件陈述，此处未核查其外部链接。

本页对比几种模型如何组合局部／有状态计算与全局计算。

### Four recurring mechanisms｜四类常见机制

![四类长上下文机制](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-17.jpg)

- Sliding-window attention.
- Linear attention or recurrent models.
- Sparse attention.
- KV compression.

- 滑动窗口注意力。
- 线性注意力或循环模型。
- 稀疏注意力。
- KV 压缩。

本页列出后续讨论的四类架构机制。

### Sliding-window attention｜滑动窗口注意力

![滑动窗口因果掩码](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-18.jpg)

Causal window mask: `Mᵢⱼ⁽ʷ⁾ = 0` when `0 ≤ i − j < w`, and `−∞` otherwise. The diagram distinguishes Visible local history from Outside window / future.

因果窗口掩码：当 `0 ≤ i − j < w` 时 `Mᵢⱼ⁽ʷ⁾ = 0`，否则为 `−∞`。图中区分可见的局部历史与窗口外／未来位置。

Using the same attention equation, work falls from `O(n²)` to `O(nw)`. A local layer cannot directly retrieve distant tokens.

沿用相同的注意力公式，计算量从 `O(n²)` 降到 `O(nw)`。局部层不能直接检索远距离 token。

New variable: `w` is the number of causal positions retained by each query. Source shown on slide: Longformer · Beltagy et al., 2020.

新变量：`w` 是每个 query 保留的因果位置数量。幻灯片标注来源：Longformer，Beltagy 等，2020。

本页给出滑动窗口的掩码、复杂度收益及直接访问远距离信息的限制。

### Softmax attention｜Softmax 注意力

![Softmax 注意力与不断增长的 KV 缓存](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-19.jpg)

Past representation: Growing KV cache. Retain every prior `kᵢ, vᵢ`; compare `qₜ` with every `kᵢ`. Explicit token-level access · `O(t)` decode comparisons.

过去信息的表示：不断增长的 KV 缓存。保留之前每个 `kᵢ、vᵢ`，将 `qₜ` 与每个 `kᵢ` 比较。它能显式访问单个 token；解码时需要 `O(t)` 次比较。

Normalized causal score: `aₜᵢ = exp(qₜᵀkᵢ / √dₖ) / Σⱼ₌₁ᵗ exp(qₜᵀkⱼ / √dₖ)`. Read from explicit values: `oₜ = Σᵢ₌₁ᵗ aₜᵢvᵢ`.

归一化的因果得分：`aₜᵢ = exp(qₜᵀkᵢ / √dₖ) / Σⱼ₌₁ᵗ exp(qₜᵀkⱼ / √dₖ)`。从显式保存的 value 中读取：`oₜ = Σᵢ₌₁ᵗ aₜᵢvᵢ`。

New variable: `aₜᵢ` is the normalized causal attention weight from query t to key i. Source shown on slide: Attention Is All You Need · Vaswani et al., NeurIPS 2017.

新变量：`aₜᵢ` 是第 t 个 query 对第 i 个 key 的归一化因果注意力权重。幻灯片标注来源：Attention Is All You Need，Vaswani 等，NeurIPS 2017。

本页用 Softmax 注意力说明逐 token 保留 KV 与显式访问历史的代价。

### Linear attention｜线性注意力

![线性注意力固定矩阵状态](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-20.jpg)

Past representation: Fixed matrix state. `Sₜᵀ` stores an online mapping from keys to values. Additive writes · interference is not explicitly erased.

过去信息的表示：固定大小的矩阵状态。`Sₜᵀ` 在线保存从 key 到 value 的映射。写入采用累加方式；干扰不会被显式抹除。

1 · Start from standard attention: `oₜ = Σᵢ₌₁ᵗ softmaxᵢ(qₜᵀkᵢ / √dₖ)vᵢ`. 2 · Replace normalization with a bilinear score: `softmaxᵢ(qₜᵀkᵢ / √dₖ) → qₜᵀkᵢ`.

1 · 从标准注意力出发：`oₜ = Σᵢ₌₁ᵗ softmaxᵢ(qₜᵀkᵢ / √dₖ)vᵢ`。2 · 将归一化权重替换为双线性得分：`softmaxᵢ(qₜᵀkᵢ / √dₖ) → qₜᵀkᵢ`。

3 · Reassociate, then update recurrently: `oₜ = Σᵢ₌₁ᵗ(qₜᵀkᵢ)vᵢ = (Σᵢ₌₁ᵗ kᵢvᵢᵀ)ᵀqₜ = Sₜᵀqₜ`; `Sₜ = Sₜ₋₁ + kₜvₜᵀ`.

3 · 重新结合求和项，再循环更新：`oₜ = Σᵢ₌₁ᵗ(qₜᵀkᵢ)vᵢ = (Σᵢ₌₁ᵗ kᵢvᵢᵀ)ᵀqₜ = Sₜᵀqₜ`；`Sₜ = Sₜ₋₁ + kₜvₜᵀ`。

Key step: replacing query-normalized softmax weights with bilinear scores lets us reorder the sum. `Sₜ ∈ ℝᵈᵏˣᵈᵛ` stores that fixed-size recurrent memory. Source shown on slide: Transformers are RNNs · Katharopoulos et al., ICML 2020.

关键步骤：用双线性得分取代按 query 归一化的 Softmax 权重，使求和可以重新排序。`Sₜ ∈ ℝᵈᵏˣᵈᵛ` 保存固定大小的循环记忆。幻灯片标注来源：Transformers are RNNs，Katharopoulos 等，ICML 2020。

本页通过公式展示如何以固定大小状态累积 key 与 value 的关联。

### DeltaNet｜DeltaNet

![DeltaNet 定向校正](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-21.jpg)

Memory operation: Targeted correction. Read the current association, then write only its prediction error. Correct along `kₜ`; unrelated memory persists.

记忆操作：定向校正。先读取当前关联，再只写入预测误差。沿 `kₜ` 方向修正；无关的记忆得以保留。

Prediction and error: `v̂ₜ = Sₜ₋₁ᵀkₜ`, `eₜ = vₜ − v̂ₜ`. Delta-rule write: `Sₜ = Sₜ₋₁ + βₜkₜeₜᵀ`, `oₜ = Sₜᵀqₜ`.

预测与误差：`v̂ₜ = Sₜ₋₁ᵀkₜ`，`eₜ = vₜ − v̂ₜ`。Delta 规则写入：`Sₜ = Sₜ₋₁ + βₜkₜeₜᵀ`，`oₜ = Sₜᵀqₜ`。

New variables: `v̂ₜ` is the current memory prediction; `eₜ` is its error; `βₜ ∈ [0,1]` is the correction strength. Source shown on slide: Linear Transformers Are Secretly Fast Weight Programmers · Schlag et al., ICML 2021.

新变量：`v̂ₜ` 是当前记忆的预测值；`eₜ` 是预测误差；`βₜ ∈ [0,1]` 是校正强度。幻灯片标注来源：Linear Transformers Are Secretly Fast Weight Programmers，Schlag 等，ICML 2021。

本页说明 DeltaNet 在既有矩阵状态上按预测误差定向更新。

### Gated DeltaNet｜门控 DeltaNet

![Gated DeltaNet 标量遗忘](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-22.jpg)

New operation: Scalar forgetting. Decay the entire memory before applying the same targeted correction. `αₜ`: global retention · `βₜ`: targeted edit.

新增操作：标量遗忘。先让整个记忆衰减，再应用同样的定向校正。`αₜ` 控制全局保留；`βₜ` 控制定向修改。

Whole-state decay: `S̃ₜ₋₁ = αₜSₜ₋₁`. Correction after decay: `Sₜ = S̃ₜ₋₁ + βₜkₜ(vₜ − S̃ₜ₋₁ᵀkₜ)ᵀ`.

整体状态衰减：`S̃ₜ₋₁ = αₜSₜ₋₁`。衰减后的校正：`Sₜ = S̃ₜ₋₁ + βₜkₜ(vₜ − S̃ₜ₋₁ᵀkₜ)ᵀ`。

New variables: `αₜ ∈ [0,1]` is a scalar retention gate; `S̃ₜ₋₁` is the decayed memory. Setting `αₜ = 1` recovers DeltaNet. Source shown on slide: Gated Delta Networks · Yang et al., 2024.

新变量：`αₜ ∈ [0,1]` 是标量保留门；`S̃ₜ₋₁` 是衰减后的记忆。令 `αₜ = 1` 即回到 DeltaNet。幻灯片标注来源：Gated Delta Networks，Yang 等，2024。

本页在 DeltaNet 的定向校正前加入全局记忆衰减。

### Kimi Delta Attention｜Kimi Delta 注意力

![Kimi Delta Attention 分通道遗忘](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-23.jpg)

New operation: Channelwise forgetting. Give each key-space feature its own memory lifetime. Fine-grained retention · same targeted correction.

新增操作：分通道遗忘。为 key 空间的每个特征设置不同的记忆寿命。保留控制更细，同时沿用定向校正。

Per-channel decay: `Dₜ = Diag(αₜ)`, `S̃ₜ₋₁ = DₜSₜ₋₁`. KDA recurrence: `Sₜ = (I − βₜkₜkₜᵀ)DₜSₜ₋₁ + βₜkₜvₜᵀ`.

逐通道衰减：`Dₜ = Diag(αₜ)`，`S̃ₜ₋₁ = DₜSₜ₋₁`。KDA 的循环更新：`Sₜ = (I − βₜkₜkₜᵀ)DₜSₜ₋₁ + βₜkₜvₜᵀ`。

New variables: `αₜ ∈ [0,1]ᵈᵏ` is the vector retention gate; `Dₜ` is its diagonal matrix; `I` is the `dₖ × dₖ` identity. Equal retention in every channel recovers Gated DeltaNet. Source shown on slide: Kimi Linear / KDA · Kimi Team, 2025.

新变量：`αₜ ∈ [0,1]ᵈᵏ` 是向量保留门；`Dₜ` 是对应的对角矩阵；`I` 是 `dₖ × dₖ` 单位矩阵。每个通道采用相同保留率时，退化为 Gated DeltaNet。幻灯片标注来源：Kimi Linear / KDA，Kimi Team，2025。

本页将整体衰减细化为不同特征通道各自的衰减。

### Sparse attention｜稀疏注意力

![固定模式与内容相关稀疏注意力](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-24.jpg)

Fixed pattern · Input-independent: `Sᶠⁱˣᵉᵈᵢ = {j ≤ i : i − j < w} ∪ (G ∩ [1,i])`. Predictable cost; the pattern cannot adapt to the query.

固定模式／与输入无关：`Sᶠⁱˣᵉᵈᵢ = {j ≤ i : i − j < w} ∪ (G ∩ [1,i])`。成本可预测，但访问模式不能随 query 改变。

Content-dependent · Query-specific: `Sᵈʸⁿᵢ = TopKⱼ≤ᵢ g(qᵢ,kⱼ)`. Adaptive retrieval; selector errors exclude relevant keys.

内容相关／针对 query：`Sᵈʸⁿᵢ = TopKⱼ≤ᵢ g(qᵢ,kⱼ)`。它能自适应检索，但选择器出错时会排除相关 key。

Both renormalize over the retained set: `Aᵢⱼ = softmaxⱼ∈Sᵢ(qᵢᵀkⱼ / √dₖ)`, `oᵢ = Σⱼ∈Sᵢ Aᵢⱼvⱼ`. New variables: `G` is a fixed set of global positions; `g` is a learned selector; `|Sᵈʸⁿᵢ| = K`.

两者都在保留的位置集合上重新归一化：`Aᵢⱼ = softmaxⱼ∈Sᵢ(qᵢᵀkⱼ / √dₖ)`，`oᵢ = Σⱼ∈Sᵢ Aᵢⱼvⱼ`。新变量：`G` 是固定的全局位置集合；`g` 是学习得到的选择器；`|Sᵈʸⁿᵢ| = K`。

Sources shown on slide: Fixed local + global pattern · Longformer, 2020; Content-dependent top-K · DeepSeek Sparse Attention, 2025.

幻灯片标注来源：固定局部加全局模式，Longformer，2020；内容相关 Top-K，DeepSeek Sparse Attention，2025。

本页比较固定稀疏模式与按内容选 key 的稀疏模式。

### KV compression｜KV 压缩

![MHA GQA MQA MLA 的 KV 缓存示意](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-25.jpg)

The diagram compares Multi-Head Attention (MHA), Grouped-Query Attention (GQA), Multi-Query Attention (MQA), and Multi-Head Latent Attention (MLA). Labels identify Queries, Keys, Values, and what is Cached During Inference.

图示比较多头注意力（MHA）、分组查询注意力（GQA）、多查询注意力（MQA）和多头潜在注意力（MLA）。标签区分 query、key、value 以及推理时缓存的部分。

MLA caches the latent and reconstructs head-specific keys and values: `cₜᴷⱽ = Wᴰᴷⱽ zₜ`, `kₜ⁽ʰ⁾ = Wᵁᴷ⁽ʰ⁾ cₜᴷⱽ`, `vₜ⁽ʰ⁾ = Wᵁⱽ⁽ʰ⁾ cₜᴷⱽ`.

MLA 缓存低维潜在表示，再重建各个注意力头的 key 和 value：`cₜᴷⱽ = Wᴰᴷⱽ zₜ`，`kₜ⁽ʰ⁾ = Wᵁᴷ⁽ʰ⁾ cₜᴷⱽ`，`vₜ⁽ʰ⁾ = Wᵁⱽ⁽ʰ⁾ cₜᴷⱽ`。

New variables: `cₜᴷⱽ` is the cached latent; `h` indexes heads; `Wᴰ` compresses and `Wᵁᴷ, Wᵁⱽ` recover per-head K,V. Sources shown on slide: GQA · Ainslie et al., 2023; Attention comparison and MLA · DeepSeek-V2, 2024.

新变量：`cₜᴷⱽ` 是缓存的潜在表示；`h` 标记注意力头；`Wᴰ` 负责压缩，`Wᵁᴷ、Wᵁⱽ` 负责恢复各头的 K、V。幻灯片标注来源：GQA，Ainslie 等，2023；注意力对比与 MLA，DeepSeek-V2，2024。

本页展示通过共享或压缩 KV 表示减少缓存占用的几种结构。

## Training long-context models｜训练长上下文模型

### Training long-context models｜训练长上下文模型

![长上下文模型训练章节](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-26.jpg)

Training long-context models.

训练长上下文模型。

本页开启长上下文训练这一部分。

### Short-to-long training｜由短到长的训练

![由短到长的训练阶段](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-27.jpg)

Short pretraining: abundant data · lower cost; 4K–8K. Continued training: long documents · packed sequences; 32K–128K. Long adaptation: task traces · synthetic curricula; 128K+.

短序列预训练：数据充足、成本较低；4K–8K。继续训练：长文档、打包序列；32K–128K。长上下文适配：任务轨迹、合成课程数据；128K 以上。

本页给出课件中的三个训练阶段及对应的长度区间。

### Absolute positional encodings｜绝对位置编码

![绝对位置编码与正弦公式](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-28.jpg)

Input to the first layer: token state `E[xₜ]` + position vector `pₜ`; `zₜ = E[xₜ] + pₜ`.

第一层输入：token 状态 `E[xₜ]` 加位置向量 `pₜ`；`zₜ = E[xₜ] + pₜ`。

Fixed sinusoidal encoding: `pₜ,₂ₗ = sin(t/ωₗ)`, `pₜ,₂ₗ₊₁ = cos(t/ωₗ)`, `ωₗ = 10000^(2ℓ/d)`.

固定正弦位置编码：`pₜ,₂ₗ = sin(t/ωₗ)`，`pₜ,₂ₗ₊₁ = cos(t/ωₗ)`，`ωₗ = 10000^(2ℓ/d)`。

New variables: `xₜ` is a token ID; `E` is the embedding table; `pₜ` is the positional vector; `ℓ` indexes sinusoid pairs. Position enters before the projections that produce Q, K, and V. Learned absolute embeddings have a fixed table; sinusoids define positions analytically.

新变量：`xₜ` 是 token ID；`E` 是嵌入表；`pₜ` 是位置向量；`ℓ` 标记正弦／余弦成对维度。位置信息在生成 Q、K、V 的投影之前加入。学习式绝对位置嵌入依赖固定表；正弦方式以解析公式定义位置。

Source shown on slide: Transformer positional encoding · Vaswani et al., 2017.

幻灯片标注来源：Transformer 位置编码，Vaswani 等，2017。

本页介绍把绝对位置向量直接加到 token 表示上的方法。

### Rotary position embeddings (RoPE)｜旋转位置嵌入（RoPE）

![RoPE 旋转 Q K 与相对位移](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-29.jpg)

Rotate rows of Q and K: `q̃ᵢ = R(i)qᵢ`, `k̃ⱼ = R(j)kⱼ`. Relative angle: `j − i`.

旋转 Q 和 K 的行：`q̃ᵢ = R(i)qᵢ`，`k̃ⱼ = R(j)kⱼ`。相对角度：`j − i`。

The score depends on relative displacement: `q̃ᵢᵀk̃ⱼ = qᵢᵀR(j − i)kⱼ`. New variable: `R(t)` is block-diagonal in 2D rotations with angles `tθₗ`.

打分取决于相对位移：`q̃ᵢᵀk̃ⱼ = qᵢᵀR(j − i)kⱼ`。新变量：`R(t)` 是由旋转角为 `tθₗ` 的二维旋转块组成的块对角矩阵。

V is unchanged; attention uses the same equation with rotated Q and K. Source shown on slide: RoFormer · Su et al., Neurocomputing 2024.

V 不变；注意力仍使用原有公式，但代入旋转后的 Q 和 K。幻灯片标注来源：RoFormer，Su 等，Neurocomputing 2024。

本页说明 RoPE 如何通过旋转 Q、K，让打分包含相对位置信息。

### No positional encoding (NoPE)｜无位置编码（NoPE）

![NoPE 与因果顺序](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-30.jpg)

Input to the first layer: token state only, `zₜ = E[xₜ]`. The model layers use causal order. Attention equation is unchanged: `A = softmax((QKᵀ + M) / √dₖ)`, `O = AV`.

第一层输入只有 token 状态，`zₜ = E[xₜ]`。模型层利用因果顺序。注意力公式保持不变：`A = softmax((QKᵀ + M) / √dₖ)`，`O = AV`。

Order is inferred from causal computation or recurrent dynamics—not from `pₜ` or `R(t)`. This removes position extrapolation, but not the need to train long-range behavior.

顺序来自因果计算或循环动态，而非 `pₜ` 或 `R(t)`。这消除了位置编码外推问题，但仍需要训练模型的长距离行为。

Sources shown on slide: NoPE length generalization · Kazemnejad et al., NeurIPS 2023; Kimi K3 · NoPE with recurrent KDA.

幻灯片标注来源：NoPE 长度泛化，Kazemnejad 等，NeurIPS 2023；Kimi K3 的 NoPE 与循环 KDA。

本页展示不显式注入位置向量的建模方式及其训练要求。

### Position interpolation｜位置插值

![RoPE 位置插值](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-31.jpg)

Pretraining range: `0 → L`. Target range: `0 → L′ = sL`. Evaluate target position t using the familiar phase `t/s`.

预训练范围：`0 → L`。目标范围：`0 → L′ = sL`。在目标位置 t 使用模型熟悉的相位 `t/s` 进行计算。

Uniform position interpolation: `R(t) → R(t/s)`; equivalently `θₗ → θₗ/s`. New variables: `L` and `L′` are original and target limits; `s = L′/L`.

均匀位置插值：`R(t) → R(t/s)`；等价地，`θₗ → θₗ/s`。新变量：`L、L′` 分别是原始和目标长度上限；`s = L′/L`。

Every RoPE dimension is stretched by the same scale `s`. Long positions stay inside the phase range observed during pretraining. Source shown on slide: Position Interpolation · Chen et al., 2023.

RoPE 的每个维度都按同一比例 `s` 拉伸。较长位置因此落在预训练见过的相位范围内。幻灯片标注来源：Position Interpolation，Chen 等，2023。

本页说明通过统一缩放 RoPE 位置相位扩展处理长度。

### YaRN｜YaRN

![YaRN 频率选择插值与温度修正](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-32.jpg)

Long wavelength: interpolate fully. Middle: blend. Short wavelength: keep local phase.

长波长：完全插值。中间区域：混合两种处理。短波长：保留局部相位。

Frequency-selective interpolation: `θ′ₗ = (1 − γₗ)θₗ/s + γₗθₗ`, `0 ≤ γₗ ≤ 1`. Attention-temperature adjustment: `A = softmax((Q̃K̃ᵀ + M)/(τ√dₖ))`, `√(1/τ) = 0.1 ln s + 1`.

按频率选择插值：`θ′ₗ = (1 − γₗ)θₗ/s + γₗθₗ`，`0 ≤ γₗ ≤ 1`。注意力温度调整：`A = softmax((Q̃K̃ᵀ + M)/(τ√dₖ))`，`√(1/τ) = 0.1 ln s + 1`。

New variables: `γₗ` ramps from 0 for long wavelengths to 1 for short wavelengths; `τ` is attention temperature. Long-wavelength dimensions are interpolated; short-wavelength dimensions preserve local distinctions.

新变量：`γₗ` 从长波长维度的 0 逐步升至短波长维度的 1；`τ` 是注意力温度。长波长维度被插值，短波长维度保留局部区分能力。

The temperature correction counteracts attention-entropy drift at larger extension scales. The published formula for `τ` was fit on LLaMA models; it is a recipe, not a universal constant. Source shown on slide: YaRN · Peng et al., ICLR 2024.

温度修正用于抵消扩展尺度增大时的注意力熵漂移。已发表的 `τ` 公式是在 LLaMA 模型上拟合得到的，是一套做法而非通用常数。幻灯片标注来源：YaRN，Peng 等，ICLR 2024。

本页说明 YaRN 分频率处理位置插值，并辅以注意力温度修正。

### Model-specific extension paths｜不同模型的上下文扩展路径

![模型上下文扩展方法表](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-33.jpg)

| Model | Context-length training | Position method | How it reaches maximum context |
| --- | --- | --- | --- |
| Qwen3.8-Flash-Next | 262K native; full curriculum undisclosed | partial RoPE | YaRN extension to 1M |
| DeepSeek V4 | 4K → 16K → 64K → 1M | partial RoPE | progressive training + YaRN |
| GLM-5.3-Flash | 1M native; exact curriculum undisclosed | NoPE in main attention | no RoPE rescaling |
| Kimi K3 | 8K → 64K → 256K → 1M | NoPE | progressive training to 1M |
| Nemotron 3 Ultra | 1M long-context CPT; SFT to 512K | implicit order in Mamba; no RoPE | trained/evaluated at long lengths |
| Inkling | 1M context; curriculum undisclosed | relative position embedding | learned relative representation |

| 模型 | 上下文长度训练 | 位置方法 | 达到最大上下文长度的方法 |
| --- | --- | --- | --- |
| Qwen3.8-Flash-Next | 原生 262K；完整训练课程未披露 | 部分 RoPE | 以 YaRN 扩展至 1M |
| DeepSeek V4 | 4K → 16K → 64K → 1M | 部分 RoPE | 渐进训练 + YaRN |
| GLM-5.3-Flash | 原生 1M；确切训练课程未披露 | 主要注意力中使用 NoPE | 不对 RoPE 重新缩放 |
| Kimi K3 | 8K → 64K → 256K → 1M | NoPE | 渐进训练至 1M |
| Nemotron 3 Ultra | 1M 长上下文继续预训练；SFT 至 512K | Mamba 中隐含顺序；无 RoPE | 在长序列上训练／评估 |
| Inkling | 1M 上下文；训练课程未披露 | 相对位置嵌入 | 学习相对表示 |

Sources named on slide: Qwen, DeepSeek, GLM, Kimi, Nemotron, Inkling. The external sources were not checked here.

幻灯片列出的来源：Qwen、DeepSeek、GLM、Kimi、Nemotron、Inkling。此处未核查外部来源。

本页对比课件列出的模型如何结合长度训练与位置处理。

### Long-context data examples｜长上下文数据示例

![四种长上下文数据](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-34.jpg)

Long documents · coherent natural structure: Books, codebases, repositories, and multi-document corpora.

长文档／连贯的自然结构：书籍、代码库、仓库及多文档语料。

Packed examples · high token utilization: Efficient, but boundaries and cross-example leakage matter.

打包样本／较高的 token 利用率：效率更高，但要注意样本边界和跨样本信息泄漏。

Agent trajectories · actions + observations: Teach long-horizon recovery, state tracking, and tool use.

智能体轨迹／动作加观察：用于训练长时程恢复、状态追踪和工具使用。

Synthetic tasks · controlled dependencies: Place evidence and distractors at designed positions.

合成任务／可控依赖：把证据和干扰项放在设计好的位置。

本页列出四类用于长上下文训练的数据及其特点。

### Long-context data mixtures｜长上下文数据混合

![不同模型的长上下文数据混合表](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-35.jpg)

| Model | Natural long data | Constructed supervision | Length curriculum |
| --- | --- | --- | --- |
| Kimi K3 | cleaned, upsampled documents + video | permuted multimodal subtasks with evidence across the full context | 8K → 64K → 256K → 1M |
| GLM-5 | documents; repository files, issues, PRs, and diffs | synthetic dependencies + agent trajectories | 32K → 128K → 200K |
| Nemotron 3 Ultra | long-document QA | multi-document reasoning, sequential scans, synthetic tables | 33B-token 1M CPT; SFT to 512K |
| DeepSeek V4 | scientific papers + technical reports | agentic post-training after long-context pretraining | 4K → 16K → 64K → 1M |

| 模型 | 自然长数据 | 构造的监督数据 | 长度训练课程 |
| --- | --- | --- | --- |
| Kimi K3 | 清洗并上采样的文档加视频 | 证据分布于完整上下文中的置换多模态子任务 | 8K → 64K → 256K → 1M |
| GLM-5 | 文档；仓库文件、issue、PR 和 diff | 合成依赖与智能体轨迹 | 32K → 128K → 200K |
| Nemotron 3 Ultra | 长文档问答 | 多文档推理、顺序扫描、合成表格 | 330 亿 token 的 1M 长度继续预训练；SFT 至 512K |
| DeepSeek V4 | 科学论文加技术报告 | 长上下文预训练之后的智能体后训练 | 4K → 16K → 64K → 1M |

The shared recipe is coherent long sources + tasks whose answer depends on distant evidence + progressive length growth. Sources shown on slide: Kimi K3, GLM-5, Nemotron 3 Ultra, DeepSeek V4.

课件归纳的共同做法是：连贯的长篇来源 + 答案依赖远距离证据的任务 + 逐步增加训练长度。幻灯片标注来源：Kimi K3、GLM-5、Nemotron 3 Ultra、DeepSeek V4。

本页对比几种模型使用的长数据、监督任务与长度安排；这些是课件列举的案例。

### Context parallelism｜上下文并行

![环形上下文并行示意](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-36.jpg)

The diagram labels an Outer Query Loop and a Key and Value Inner Loop. Blocks of queries, keys, and values move through blockwise attention and blockwise feedforward steps; key and value blocks are computed and sent to the next device, then received from the previous device.

图中标出外层 query 循环与内层 key/value 循环。分块的 query、key、value 经分块注意力和分块前馈步骤处理；key/value 块会计算后发给下一台设备，并从上一台设备接收。

Memory / device: `O(ndₖ/P)`. Communication: overlapped with block attention. Total work: `O(n²dₖ)` · exact, not sparse.

每台设备的内存：`O(ndₖ/P)`。通信：与分块注意力计算重叠。总工作量：`O(n²dₖ)`；这是精确注意力，并非稀疏注意力。

Sources shown on slide: Ring Attention · Liu et al., 2023; Megatron context parallelism.

幻灯片标注来源：Ring Attention，Liu 等，2023；Megatron 上下文并行。

本页展示把长序列分散到多台设备以降低单设备内存占用的方式，同时保留总体精确注意力计算。

## Prompt and KV caching｜提示词与 KV 缓存

### Prompt and KV caching｜提示词与 KV 缓存

![提示词与 KV 缓存章节](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-37.jpg)

Prompt and KV caching.

提示词与 KV 缓存。

本页开启缓存与复用这一部分。

### KV caching during decoding｜解码过程中的 KV 缓存

![三次调用中的 KV 复用](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-38.jpg)

Legend: cached input · regular input · model output · tool result.

图例：缓存输入、常规输入、模型输出、工具结果。

Call 1: new input → output → tool result; create prompt KV and decode output. Call 2: cached prefix → new input → output → tool result; the tool result returns as new input. Call 3: a longer cached prefix → new input → output → tool result; the reusable prefix keeps growing.

第 1 次调用：新输入 → 输出 → 工具结果；建立提示词 KV 并解码输出。第 2 次调用：已缓存的前缀 → 新输入 → 输出 → 工具结果；工具结果作为新输入返回。第 3 次调用：更长的已缓存前缀 → 新输入 → 输出 → 工具结果；可复用前缀继续增长。

Within a call: output tokens extend the KV cache during decode. Between calls: the tool result returns as new input; after prefill, it joins the reusable prefix. Source shown on slide: KV and prompt-state reuse · Prompt Cache, MLSys 2024.

单次调用内：输出 token 在解码时扩展 KV 缓存。两次调用之间：工具结果作为新输入返回；预填充后，它加入可复用前缀。幻灯片标注来源：KV 与提示词状态复用，Prompt Cache，MLSys 2024。

本页区分调用内的 KV 追加与跨调用的前缀复用。

### Empirical benefits of cache reuse｜缓存复用的实测收益

![两项缓存复用研究图](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-39.jpg)

Prompt Cache: Compute grows faster than loading cached attention state; the crossover depends on hardware.

Prompt Cache：重新计算的开销增长快于加载已缓存注意力状态的开销；两者的交叉点取决于硬件。

Can I Buy Your KV Cache?: One-time prefill is amortized across readers; per-call cost approaches the reuse-step floor.

Can I Buy Your KV Cache?：一次性的预填充成本可由多个读取者分摊；每次调用的成本逐渐接近复用步骤本身的下限。

Measured physical cost and provider API price are different quantities. Sources shown on slide: Prompt Cache · Gim et al., 2024; Can I Buy Your KV Cache? · 2026.

实测物理成本与服务商 API 价格是不同的量。幻灯片标注来源：Prompt Cache，Gim 等，2024；Can I Buy Your KV Cache?，2026。

The plots contain small labels and precise datapoints that are not reliably legible at this scale.

图中小字与精确数据点在当前清晰度下无法可靠辨认，因此没有逐项转录。

本页引用两项研究说明缓存复用的收益，并提醒区分硬件成本与 API 定价。

### Cached-token API pricing｜缓存 token 的 API 定价

![不同模型缓存输入定价表](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-40.jpg)

USD per 1M tokens; prices checked Aug. 30, 2026.

单位为每 100 万 token 的美元价格；课件标注的查价日期为 2026 年 8 月 30 日。

| Model | Cached input | Regular input | Output |
| --- | ---: | ---: | ---: |
| DeepSeek V4 Flash | $0.007–0.014 | $0.22–0.44 | $0.66–1.32 |
| GLM-5.2 | $0.26 | $1.40 | $4.40 |
| Kimi K3 | $0.30 | $3.00 | $15.00 |
| GPT-5.6 Luna | $0.02 | $0.20 | $1.20 |
| GPT-5.6 Sol | $0.40 | $4.00 | $20.00 |
| Claude Opus 5 | $0.50 | $5.00 | $25.00 |

| 模型 | 缓存命中输入 | 常规输入 | 输出 |
| --- | ---: | ---: | ---: |
| DeepSeek V4 Flash | $0.007–0.014 | $0.22–0.44 | $0.66–1.32 |
| GLM-5.2 | $0.26 | $1.40 | $4.40 |
| Kimi K3 | $0.30 | $3.00 | $15.00 |
| GPT-5.6 Luna | $0.02 | $0.20 | $1.20 |
| GPT-5.6 Sol | $0.40 | $4.00 | $20.00 |
| Claude Opus 5 | $0.50 | $5.00 | $25.00 |

“Cached” means a cache read/hit; cache creation may be billed separately. DeepSeek range: off-peak–peak. Sources named on slide: DeepSeek, Z.AI, Kimi, OpenAI, Anthropic.

“缓存”指读取缓存／命中缓存；创建缓存可能另行计费。DeepSeek 的价格区间对应非高峰期至高峰期。幻灯片列出的来源：DeepSeek、Z.AI、Kimi、OpenAI、Anthropic。

本页记录课件在指定日期列出的价格；这些是课件数据，不代表当前实时报价。

### Paged KV-cache allocation｜分页式 KV 缓存分配

![PagedAttention 的逻辑块与物理块](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-41.jpg)

The embedded example labels Request A, Prompt, Outputs, Logical KV blocks, Block Table, and Physical KV blocks (on GPU DRAM). The prompt is “Four score and seven years ago our”; the outputs shown are “fathers” and “brought”.

嵌入示例标出请求 A、提示词、输出、逻辑 KV 块、块表，以及位于 GPU 显存中的物理 KV 块。图中的提示词是 “Four score and seven years ago our”；展示的输出词是 “fathers” 和 “brought”。

Block-table translation · vLLM / PagedAttention · Kwon et al., SOSP 2023.

块表映射；幻灯片标注来源：vLLM / PagedAttention，Kwon 等，SOSP 2023。

本页用逻辑块、块表和物理块说明分页式 KV 缓存的映射关系。

### RadixAttention prefix sharing｜RadixAttention 前缀共享

![RadixAttention 匹配分裂与淘汰](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-42.jpg)

3 · Match: reuse prefix, append suffix. 4 · Split: share the common prefix. 5 · Evict: remove an LRU leaf.

3 · 匹配：复用前缀并追加后缀。4 · 分裂：共享公共前缀。5 · 淘汰：移除最近最少使用的叶节点。

The example tree shows requests with the shared opening “You are a helpful assistant.” and different user turns; the orange dashed leaf is marked “evicted”.

示例树展示多个请求共享 “You are a helpful assistant.” 开头，随后接不同的用户轮次；橙色虚线叶节点标为“已淘汰”。

Source shown on slide: RadixAttention operations (steps 3–5) · SGLang · Zheng et al., 2023.

幻灯片标注来源：RadixAttention 的第 3–5 步操作，SGLang，Zheng 等，2023。

本页展示前缀树如何匹配、拆分和淘汰可复用的缓存段。

### Cache-aware request routing｜感知缓存的请求路由

![缓存命中与队列惩罚路由](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-43.jpg)

Incoming request: prefix hash A → Cache-aware router: score = reusable prefix − queue penalty → Worker 1: 18K match · queue 2; Worker 2: 2K match · queue 0.

新请求：前缀哈希 A → 感知缓存的路由器：得分 = 可复用前缀 − 队列惩罚 → 工作节点 1：匹配 18K，队列长度 2；工作节点 2：匹配 2K，队列长度 0。

Source shown on slide: SGLang v0.4 · cache-aware load balancing.

幻灯片标注来源：SGLang v0.4，感知缓存的负载均衡。

本页说明请求路由需要同时考虑缓存复用量与排队负担；图中只给评分形式，未给惩罚项的具体权重。

### Prompt design for cache reuse｜有利于缓存复用的提示词设计

![四条提示词缓存复用建议](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-44.jpg)

Stabilize the prefix: instructions · tools · examples. Append changing state: new user turn · observations.

稳定前缀：指令、工具、示例。把变化的状态追加在后面：新用户轮次、观察结果。

Avoid needless churn: timestamps · reordered schemas. Measure reuse: cached tokens · TTFT · eviction.

避免无谓变动：时间戳、重排后的 schema。测量复用：缓存 token 数、TTFT、淘汰情况。

本页列出改善缓存复用的提示词组织与观测要点。

## Context compaction｜上下文压缩

### Context compaction｜上下文压缩

![上下文压缩章节](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-45.jpg)

Context compaction.

上下文压缩。

本页开启上下文压缩这一部分。

### Compaction example｜上下文压缩示例

![CI 超时案例压缩前后](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-46.jpg)

Before — Observation: CI job times out after 30 minutes. Action: Inspect the job log. Observation: 24K-line log; repeated “address already in use.” Action: Set `--workers=1` and rerun. Observation: Suite passes; log saved at `/tmp/ci.log`.

压缩前——观察：CI 作业在 30 分钟后超时。动作：检查作业日志。观察：日志有 24K 行，多次出现 “address already in use”。动作：设置 `--workers=1` 并重新运行。观察：测试套件通过；日志保存在 `/tmp/ci.log`。

After — Observation: Goal: fix CI timeout. Cause: port collision. Verified: `--workers=1` passes. Evidence: `/tmp/ci.log`. Next action: Open the PR with the tested worker setting.

压缩后——观察：目标是修复 CI 超时。原因是端口冲突。已验证：设置 `--workers=1` 后测试通过。证据：`/tmp/ci.log`。下一步动作：使用经过测试的 worker 设置创建 PR。

本页示范把冗长的行动日志压缩为目标、原因、验证结果、证据位置和下一步。

### Compaction as state estimation｜把上下文压缩视为状态估计

![历史到工作状态的压缩](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-47.jpg)

History `Hₜ` → Compactor `𝒞_B` → Working state `ŝₜ`.

历史 `Hₜ` → 压缩器 `𝒞_B` → 工作状态 `ŝₜ`。

Behavioral fidelity: `p(A_future | Hₜ) ≈ p(A_future | ŝₜ)`. Bounded representation: `ŝₜ = 𝒞(Hₜ; B)`, `|ŝₜ| ≤ B`. Recoverability: Copy exact anchors; retain pointers to source evidence.

行为保真：`p(A_future | Hₜ) ≈ p(A_future | ŝₜ)`。有界表示：`ŝₜ = 𝒞(Hₜ; B)`，`|ŝₜ| ≤ B`。可恢复性：精确保留关键锚点，并保留指向源证据的引用。

Notation: `Hₜ` is the full history; `ŝₜ` is compacted working state; `B` is its token budget; `A_future` denotes future actions.

记号：`Hₜ` 是完整历史；`ŝₜ` 是压缩后的工作状态；`B` 是其 token 预算；`A_future` 表示后续动作。

本页用三个目标描述压缩质量：保留后续行为所需信息、满足预算、能够找回证据。

### What survives compaction｜压缩后应保留什么

![压缩后保留锚点检查点与近端历史](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-48.jpg)

Model-visible context — Keep exact: Anchors, goal · constraints. Encode: Checkpoint, decisions · progress · IDs. Keep exact: Recent tail, active attempt · fresh result.

模型可见上下文——精确保留：锚点，如目标与约束。编码整理：检查点，如决策、进度与 ID。精确保留：最近一段历史，如当前尝试与新结果。

Externalize: Evidence store; 24K-line log → 3 failures + command + artifact path. Discard: duplicates · superseded attempts.

外置保存：证据存储；把 24K 行日志整理为 3 个失败点、命令和产物路径。丢弃：重复内容和已被取代的尝试。

Sources shown on slide: MemGPT · externalize and retrieve; LongLLMLingua · selective compression.

幻灯片标注来源：MemGPT 的外置存储与检索；LongLLMLingua 的选择性压缩。

本页把压缩后信息分为精确保留、编码整理、外置存储和丢弃四种处理。

### Compaction policy decisions｜上下文压缩的策略决策

![触发选择替换恢复四步决策](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-49.jpg)

1 · Trigger: token threshold, provider overflow, manual request; reserve room for the next output.

1 · 触发：token 阈值、服务商上下文溢出、手动请求；为下一次输出预留空间。

2 · Select: protect beginning, compact older region, keep recent tail; cut at a valid turn / tool boundary.

2 · 选择范围：保护开头，压缩较旧部分，保留最近历史；在有效的轮次／工具边界处切分。

3 · Replace: readable summary, structured checkpoint, opaque provider item, fresh context.

3 · 替换形式：可读摘要、结构化检查点、服务商不透明条目、新上下文。

4 · Recover: leave history unchanged, retry or reset, retain searchable history; define behavior when compaction fails.

4 · 恢复：保留原历史不变，重试或重置，保留可搜索历史；定义压缩失败时的行为。

Sources named on slide: Codex, OpenCode, Pi, Hermes, OpenHands. The slide does not assign a specific policy to each named system.

幻灯片列出的来源：Codex、OpenCode、Pi、Hermes、OpenHands。该页没有将某一具体策略逐项归属给这些系统。

本页把压缩实现拆成触发、范围、替换和失败恢复四项决策。

### Repeated compaction drift｜反复压缩造成的信息漂移

![CUDA 版本约束逐次丢失](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-50.jpg)

History: “Use CUDA 12.4” → Summary 1: “Use CUDA 12.x” → Summary 2: “Use recent CUDA” → Summary 3: “Constraint missing”.

历史：“使用 CUDA 12.4” → 摘要 1：“使用 CUDA 12.x” → 摘要 2：“使用较新的 CUDA” → 摘要 3：“约束丢失”。

Each update inherits the previous checkpoint: `ŝₖ₊₁ = 𝒞(ŝₖ ⊕ Rₖ)`. Copy anchors exactly · keep the recent tail · retrieve source evidence.

每次更新都继承上一个检查点：`ŝₖ₊₁ = 𝒞(ŝₖ ⊕ Rₖ)`。精确复制锚点、保留最近历史、检索源证据。

Source shown on slide: ReSum · summary-conditioned agent continuation.

幻灯片标注来源：ReSum，基于摘要条件的智能体续行。

本页展示反复重写摘要可能逐步弱化精确约束，直至丢失。

### Continuation-based evaluation｜基于继续执行的评估

![植入状态压缩继续执行评估](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-51.jpg)

Plant state: constraints · decisions · artifacts → Compact: apply the production policy → Continue: measure later decisions.

植入状态：约束、决策、产物 → 压缩：应用生产环境的策略 → 继续执行：测量后续决策。

State recall: constraints + identifiers. Task success: correct continuation. Efficiency: tokens + latency + cost. Stability: repeated compactions.

状态回忆：约束与标识符。任务成功：正确续行。效率：token、延迟与成本。稳定性：反复压缩后的表现。

本页提出通过压缩后的实际续行来评估状态保留、任务完成、效率和稳定性。

## Takeaways｜要点回顾

### Takeaways｜要点回顾

![要点回顾章节](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-52.jpg)

Takeaways.

要点回顾。

本页开启课程总结。

### The long-context system stack｜长上下文系统技术栈

![长上下文系统五层要点](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-53.jpg)

1 · Growth: agent loops repeatedly ingest instructions, actions, and environment observations.

1 · 增长：智能体循环反复纳入指令、动作和环境观察。

2 · Inference: prefill, decode, dense attention, and KV memory create different bottlenecks.

2 · 推理：预填充、解码、稠密注意力和 KV 内存形成不同瓶颈。

3 · Architecture: local, recurrent, sparse, and compressed mechanisms choose what history remains accessible.

3 · 架构：局部、循环、稀疏和压缩机制决定哪些历史仍可访问。

4 · Caching: stable prefixes avoid repeated prefill but do not reduce visible history.

4 · 缓存：稳定前缀避免重复预填充，但不会缩短模型可见的历史。

5 · Compaction: preserve intent, exact task state, recent work, and recovery paths—then evaluate continuation.

5 · 压缩：保留意图、精确任务状态、最近工作和恢复路径，然后评估继续执行的效果。

本页将课程内容归纳为增长、推理、架构、缓存和压缩五个层面。

### Questions｜问题讨论

![课程结束与下节课预告](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/03%20LongContext/lecture-03-long-context-images/slide-54.jpg)

Questions. Next Class: Agent Capabilities 3 — Skills and Memory.

问题讨论。下节课：智能体能力 3——技能与记忆。

本页结束本讲，并预告下一讲的主题。
