# Scientist-vLLM 在做什么，SuperBioAgent 演示什么

这份分析以 [2026 年 12 月 25 日的主线快照 27a669a](https://github.com/vLLM-HUST/scientist-lightweight-vllm/blob/27a669a3ebf006025257008c85ea8a856e5c1d51/README.md) 为准。原仓库是私有仓库，打开文中的上游链接需要相应权限。文中的“常见”根据历史任务登记次数和代表用例的优先级判断，仓库没有给出用户流量排行。

## 项目的任务

研究者通常要分别为不同模型处理批量、设备、精度、模型加载和输出。Scientist-vLLM 的研究问题是，这些推理运行时能力能在多大程度上复用，同时保持与各自参考实现相符的结果。对照实验必须固定输入、权重、精度和读出方式。吞吐量提高和结果正确性要分别核验。工作流编排、实验追踪和数据湖管理在研究范围之外。依据见[研究契约](https://github.com/vLLM-HUST/scientist-lightweight-vllm/blob/27a669a3ebf006025257008c85ea8a856e5c1d51/docs/research_contract.md)和[架构说明](https://github.com/vLLM-HUST/scientist-lightweight-vllm/blob/27a669a3ebf006025257008c85ea8a856e5c1d51/docs/architecture.md)。

可以把当前工程分成三个层次。

| 层次 | 代码和证据 | 对桌面端的影响 |
| --- | --- | --- |
| 当前安装包 | [扩展声明](https://github.com/vLLM-HUST/scientist-lightweight-vllm/blob/27a669a3ebf006025257008c85ea8a856e5c1d51/src/scientist_vllm/vllm-hust-extension-v0.3.json)、[注册入口](https://github.com/vLLM-HUST/scientist-lightweight-vllm/blob/27a669a3ebf006025257008c85ea8a856e5c1d51/src/scientist_vllm/__init__.py) | 0.1.0 是 CPU 实验验证构建。当前原生注册入口为普通文本编码探针 ScientistTextEncoder。不要据此宣传已经能用新版服务运行生物模型。 |
| 宿主与应用接入 | [调用示例](https://github.com/vLLM-HUST/scientist-lightweight-vllm/blob/27a669a3ebf006025257008c85ea8a856e5c1d51/examples/native_requests/README.md)、[并发请求](https://github.com/vLLM-HUST/scientist-lightweight-vllm/blob/27a669a3ebf006025257008c85ea8a856e5c1d51/tests/native/host_loopback/parallel-dev733.md)、[请求标识](https://github.com/vLLM-HUST/scientist-lightweight-vllm/blob/27a669a3ebf006025257008c85ea8a856e5c1d51/tests/native/host_loopback/request-id-dev733.md) | 上游希望应用使用标准 OpenAI 兼容客户端。模型公开名、服务地址和鉴权由服务方提供。宿主维护请求生命周期。客户端无需导入装配图或底层插件。 |
| 历史任务及验收 | [历史目录](https://github.com/vLLM-HUST/scientist-lightweight-vllm/blob/27a669a3ebf006025257008c85ea8a856e5c1d51/docs/benchmark/model_tasks.json)、[审计清单](https://github.com/vLLM-HUST/scientist-lightweight-vllm/blob/27a669a3ebf006025257008c85ea8a856e5c1d51/docs/benchmark/model_task_coverage.zh-CN.md) | 适合用来决定交互形式、示例和结果图。历史证据绑定具体版本、检查点、用例与设备。 |

新发行构建收敛为一个 Scientist-vLLM 领域模块。旧的装配、命令行和服务入口正在退出。按 [#144 迁移台账](https://github.com/vLLM-HUST/scientist-lightweight-vllm/blob/27a669a3ebf006025257008c85ea8a856e5c1d51/docs/history/issue144/CURRENT.md)，36 个重点场景均有局部对照，其中 28 项存在明确差异、8 项只做了部分验证，尚无一项完整等价结清。仓库明确区分旧入口退出与旧行为接续。SuperBioAgent 没有绑定这些退役接口。另见[变更记录](https://github.com/vLLM-HUST/scientist-lightweight-vllm/blob/27a669a3ebf006025257008c85ea8a856e5c1d51/docs/history/issue144/BREAKING.md)及[模块目录](https://github.com/vLLM-HUST/scientist-lightweight-vllm/blob/27a669a3ebf006025257008c85ea8a856e5c1d51/docs/modularization/README.md)。

## 任务是怎样统计的

[历史任务定义](https://github.com/vLLM-HUST/scientist-lightweight-vllm/blob/27a669a3ebf006025257008c85ea8a856e5c1d51/docs/benchmark/model_tasks.json)含 68 个模型条目，合计 157 项任务登记。同一模型可能同时提供表征、评分和生成。按 operation 字段统计，embedding 有 31 项、score 有 22 项、generate 有 16 项、mlm 有 12 项。四项合计 81 条。其余包括 sample 7 项、contact 与 fold 各 5 项、dock 2 项等。单细胞也可能登记为 embedding，因此不能把领域数与操作数叠加。

| 历史组别 | 模型条目 | 任务登记 | 示例 |
| --- | ---: | ---: | --- |
| 序列编码与任务头 | 13 | 25 | ESM-2、NT v2、RNA-FM |
| 因果生成与评分 | 10 | 24 | ProGen2、GenomeOcean |
| 翻译、生成与重写 | 4 | 11 | ProstT5、DPLM |
| 单细胞表达 | 4 | 8 | scGPT、Geneformer |
| 多路输入与分支 | 6 | 20 | ESM-MSA-1b、SegmentNT |
| 长序列与混合架构 | 7 | 18 | Caduceus、HyenaDNA |
| 结构条件 | 4 | 14 | ProteinMPNN、ESM-IF1 |
| 几何生成 | 6 | 18 | Genie、BioEmu |
| 分子对接 | 2 | 6 | DynamicBind、SurfDock |
| 结构预测及多阶段任务 | 9 | 13 | ESMFold、AlphaFold2 |
| 只登记线索 | 3 | 0 | AMPLIFY、RiNALMo、ProLLaMA |
| **总计** | **68** | **157** | |

[独立审计](https://github.com/vLLM-HUST/scientist-lightweight-vllm/blob/27a669a3ebf006025257008c85ea8a856e5c1d51/docs/benchmark/model_task_coverage.json)另选了 19 个代表模型，细分为 74 项能力。56 项在声明的用例范围内已有独立验收，8 项仅在工作流内观测，7 项未测，2 项语义仍需核定，1 项对所选发布物不适用。该统计与历史目录使用不同的任务粒度。例如，ESMFold 的折叠任务在声明用例内有独立验收，DynamicBind 的对接属于工作流内观测。两者不能等量理解。74 项也不能当作新版后端产品进度。

## 为什么首版有九个任务页面

选取依据是[模型分类指南的优先级与验证要求](https://github.com/vLLM-HUST/scientist-lightweight-vllm/blob/27a669a3ebf006025257008c85ea8a856e5c1d51/docs/benchmark/model_classification.zh-CN.md)，再按用户要给出什么输入、要读什么结果来划分页面。下表是 v0.1.1 的九项本机分析。它们由可替换的[分析执行接口](../src/main/providers/analysis.ts)驱动。右侧 AI 助手独立连接用户指定的对话服务，没有接管这些任务。

| 页面 | 来源或代表模型 | 本版可以操作的内容 | 结果如何解释 |
| --- | --- | --- | --- |
| 序列表征 | ESM-2、RNA-FM、NT v2、普通文本探针等 | 粘贴序列、导入单条 FASTA、切换整体或逐位置向量。选择 ScientistTextEncoder 可输入普通文本 | 64 维示意向量。维度和单位由本应用为展示选取 |
| 序列生成 | ProGen2、GenomeOcean、HyenaDNA | 选择符号前缀与回放长度 | 预录符号带，模拟流式显示 |
| 序列评分 | ProGen2、GenomeOcean、HyenaDNA | 输入 A 与 B 两条序列，沿横轴读取两条曲线 | 伪随机逐位置值与均值，无生物学含义 |
| 掩码预测 | ESM-2、RNA-FM、NT v2、Caduceus | 点选位置和候选数量 | 合成分布，仅展示排名靠前的候选 |
| 接触图预测 | ESM-2、RNA-FM | 调整阈值，移动指针或用方向键查看单元格 | 合成对称矩阵，计数排除重复项和对角线 |
| 蛋白质折叠 | ESMFold、AlphaFold2 | 旋转、缩放、切换带状、骨架或球体 | 展示 PDB 参考结构，选择模型不改变实验坐标 |
| 单细胞表征 | scGPT、Geneformer、UCE | 选择模拟样本、细胞数，按群体筛选点云 | 合成二维分布，无真实细胞注释 |
| 分子对接 | DynamicBind、SurfDock | 查看虚构口袋，在几个三维姿态之间切换 | 仅为空间关系示意，不计算结合或能量 |
| 性能对比 | 跨模型性能对照及 dev733 并发记录 | 在批量对比和并发回放之间切换 | 吞吐与延迟为模拟值，回放保留请求与调用的对应关系 |

「模型库 → 历史目录」保留完整的历史索引。「本地文件」显示 16 份随安装包交付的模型描述文件和用户导入的文件。登记权重只在本地保存文件信息。设计、翻译、多链输入、迭代和复杂文件任务仍有部分未提供可执行页面。那些任务需要另行确认输入文件、数据身份、输出粒度和展示要求。

## 最贴近当前重构的两个例子

1. 在「使用指南」点击「打开文本示例」，或在「序列表征 → 模型库」选择 ScientistTextEncoder。普通文本输入、整段向量输出代表当前验证包的对外形态。演示在本机生成向量，不发送 HTTP 请求。
2. 在“性能对比”选择“并发回放”。第一个场景里 6 个请求对应 4 次调用，C4 早于 C3 完成。第二个场景里 7 个请求对应 5 次调用，有 3 个请求取消。某个请求退出时，同次调用的另一个请求仍可收到结果。程序采用重新编号的 R 与 C 和示意进度，未复制上游事件标识、环境或测量数据。参考[并发事件记录](https://github.com/vLLM-HUST/scientist-lightweight-vllm/blob/27a669a3ebf006025257008c85ea8a856e5c1d51/tests/native/host_loopback/parallel-dev733.md)。

## 后端重构后的接入顺序

1. 以服务实际公开的模型名和能力为准。先用普通文本在测试服务核对鉴权、输入顺序、返回维度和取消语义，再启用对应入口。不要将历史模型目录当成服务发现接口。
2. 让 React 页面的分析请求继续通过 TaskService 提交，对话与模型文件走各自的独立接口。把真实请求的连接、错误转换、取消和超时放在主进程适配器内。区分本地任务 ID、服务返回的请求 ID 和共享调用 ID。
3. 给真实结果单独建立带来源和版本的存储，禁止用演示函数补出丢失的真实结果。关闭模拟失败和定时进度，使用服务端状态或不确定进度提示。
4. 按任务对齐单位、批量索引、部分响应、失败和导出格式。结构文件、单细胞矩阵及大规模张量的传输契约需要由后端明确后再实现。

本次核对覆盖源码入口、扩展清单、迁移资料、模型目录及任务证据和代表测试说明。没有运行上游 Python 包、设备模型或实验套件。
