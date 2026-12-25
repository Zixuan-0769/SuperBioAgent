# SuperBioAgent

一款用于讲解 [Scientist-vLLM](https://github.com/vLLM-HUST/scientist-lightweight-vllm) 推理任务的 Windows 桌面应用。从工作台发起任务，等待进度，切到其他页面继续工作，再从记录里打开可交互的结果。样例、字形、图表和运行环境都随安装包提供。

**[下载 Windows x64 安装包](https://github.com/intellistream/SuperBioAgent/releases/download/v0.1.0/SuperBioAgent-0.1.0-win-x64-setup.exe)** · [发布说明与校验文件](https://github.com/intellistream/SuperBioAgent/releases/tag/v0.1.0) · [三分钟演示指南](docs/SuperBioAgent-Quickstart.zh-CN.md) · [上游任务分析](docs/UPSTREAM.zh-CN.md)

![浅色工作台，精选结构示例和九个任务入口](docs/screenshots/workbench.png)

## 第一次运行

1. 从 Releases 下载安装包并核对 SHA-256，双击安装到当前 Windows 用户的目录。v0.1.0 未签名，Windows 可能显示“未知发布者”。下载私有发布物时需要仓库权限。
2. 打开 SuperBioAgent，在「工作台」点击「运行示例」。约 8 秒后可拖动三维参考结构、滚轮缩放，切换带状、骨架和球体视图。演示时可按 F11 全屏。
3. 在「偏好设置」选择晴空、深空、薄荷、鸢尾或跟随系统。用 Ctrl + K 找到模型或任务，在任务页用 Ctrl + Enter 提交。可以同时运行两条任务，其余按提交顺序排队。运行与排队合计最多 12 条。
4. 打开「任务记录」，查看进度、取消、重试或复看结果。用「导出」保存完整 JSON 或结果表 CSV。若要展示异常恢复，可在偏好设置打开「模拟一次失败」。

> 本版为离线交互原型，无需部署后端或下载权重。模拟时长可选约 3、8、16 秒。结果和计时只用于演示，不可用于科研结论、性能评定或临床决策。折叠页展示已有的 PDB 参考坐标。生成页回放抽象符号。对接页只展示虚构几何姿态。

## 任务从哪里来

[上游快照 27a669a](https://github.com/vLLM-HUST/scientist-lightweight-vllm/tree/27a669a3ebf006025257008c85ea8a856e5c1d51) 研究如何让不同科学模型共用推理运行时，同时保持与各自参考实现一致的结果。当时处于重构期，实验包的原生注册入口仅覆盖普通文本编码验证。可从「演示指南 → 打开文本示例」体验这一形态。

「模型图鉴」收录上游历史目录的 68 个模型条目、157 项任务登记，另行标明 19 个代表模型的 74 项能力审计。登记次数用于判断哪些交互更常见。历史验收范围、当前服务能力和桌面端的演示范围分别记录，详见[分析与证据链接](docs/UPSTREAM.zh-CN.md)。

| 独立页面 | 可以演示的交互 |
| --- | --- |
| 序列表征 | 导入单条 FASTA，切换整体与逐位置向量，或使用普通文本示例 |
| 序列生成 | 选择符号前缀和长度，观察逐步回放 |
| 序列评分 | 对照两条输入的逐位置曲线和均值 |
| 掩码预测 | 点选位置，更改候选数，比较示例分布 |
| 接触图预测 | 调整阈值，用鼠标或方向键读取矩阵 |
| 蛋白质折叠 | 旋转和缩放 1UBQ 或 1EMA 的三维参考结构 |
| 单细胞表征 | 调整样本数，按群体筛选二维散点 |
| 分子对接 | 在虚构场景中切换三维姿态 |
| 性能对比 | 对照批量与延迟，回放乱序返回和共享调用取消 |

| 三维结构 | 单细胞投影 |
| --- | --- |
| ![绿色荧光蛋白的三维参考结构](docs/screenshots/fold.png) | ![分组筛选模拟细胞](docs/screenshots/cells.png) |

<details>
<summary>查看并发回放的请求时间轴</summary>

![请求、调用和完成顺序](docs/screenshots/replay.png)

</details>

## 数据保存在何处

- 正式安装版通过 `sba://desktop` 加载内置资源，不监听 HTTP 端口。应用不要求网络、账号、服务令牌、Python 或独立 GPU。首次构建源码时需要联网下载开发工具。
- 偏好和最近 40 条任务默认以明文保存在 `%APPDATA%\SuperBioAgent\workspace-v1.json`。只使用演示数据。关闭「本地历史记录」并确认会清除磁盘任务记录。手动导出的文件单独保留，卸载也保留用户配置。
- 退出时未完成的任务在下次启动时标为「已中断」。v1 存储只保存任务与输入，已完成的模拟结果按原配置在本机重建。JSON 包含输入和结果，CSV 提供展示数据。两者都带有 `offline-simulation` 标记。

## 前端和服务的边界

| 模块 | 职责 |
| --- | --- |
| [渲染层](src/renderer/src) | React 19、TypeScript、局部状态与 CSS 主题。按任务选择表单和图表，所有服务操作通过 TaskService |
| [跨进程契约](src/shared/contracts.ts) | 请求、结果、状态、配置和 TaskService 接口。Zod 在主进程重新校验输入 |
| [预加载桥](src/preload/index.ts) | 在隔离上下文中只暴露指定操作和状态订阅 |
| [桌面主进程](src/main/index.ts) | Electron 45 原生窗口、内容安全策略、受限 IPC、保存对话框与本地存储 |
| [队列](src/main/queue.ts) · [模拟数据](src/main/simulator.ts) | 可取消计时、排队、状态变更和可替换的 Provider。生成离线展示数据 |
| [图表和三维视图](src/renderer/src/charts) | 使用 Canvas、SVG 和 Three.js 数学工具绘制，支持软件渲染 |

后端稳定后，先按实际服务公开的能力接入普通文本表征。保留 TaskService 边界，给真实任务单独定义结果存储与来源标识，将超时、身份校验、错误映射和取消放在主进程。真实请求不得走模拟结果重建逻辑。具体建议见[接入顺序](docs/UPSTREAM.zh-CN.md#后端重构后的接入顺序)。

## 从源码开发

在 Windows x64 上使用 Node.js 24 与 pnpm 11.25.0。依赖由 `pnpm-lock.yaml` 固定。源码已经包含所需的图鉴与参考结构数据，无需克隆上游仓库。

```powershell
git clone https://github.com/intellistream/SuperBioAgent.git
Set-Location SuperBioAgent
pnpm install --frozen-lockfile
pnpm dev
```

结束开发进程后，按需执行下列命令。

| 命令 | 用途 |
| --- | --- |
| `pnpm check` | 类型检查、Vitest 单元测试与格式检查 |
| `pnpm build` | 使用 electron-vite 和 Vite 8 构建主进程、预加载桥和渲染层 |
| `pnpm test:e2e` | 构建后运行 Playwright 桌面测试。每个用例使用独立的用户目录 |
| `pnpm start` | 预览已构建的桌面应用 |
| `pnpm dist:win` | 构建并通过 electron-builder 生成 NSIS x64 安装包，输出到 `release/`，不自动发布 |
| `pnpm assets` | 更新图标与第三方许可文件，改动资源或依赖时使用 |

也可以用已安装的可执行文件跑桌面测试。在 PowerShell 中把 `$env:SBA_TEST_EXE` 设为安装目录内 `SuperBioAgent.exe` 的完整路径，再运行 `pnpm test:e2e`。清除此环境变量后测试恢复使用本地构建。

需刷新静态数据时，`node scripts/catalog.mjs <上游的docs/benchmark目录>` 提取历史分类和能力统计。`node scripts/structures.mjs <PDB目录>` 从本地 `1ubq.pdb`、`1ema.pdb` 提取 A 链参考点。更新后需同步检查任务映射、来源版本和测试。

## 资料

- [上游任务分类、当前能力和历史验收范围](docs/UPSTREAM.zh-CN.md)
- [安装校验、演示顺序与快捷键](docs/SuperBioAgent-Quickstart.zh-CN.md)
- [参考结构、图标与插图来源](docs/ASSETS.zh-CN.md)
- [随应用分发的第三方许可](docs/THIRD-PARTY-NOTICES.txt)
