# SuperBioAgent

Windows 桌面分析工作台，围绕 [Scientist-vLLM](https://github.com/vLLM-HUST/scientist-lightweight-vllm) 常见任务提供九个独立页面。你可以打开模型文件，查看执行流程，切换页面继续工作，再从记录里打开结果。右侧 AI 助手可以连接你指定的对话服务。

**[下载 v0.1.1 · Windows x64](https://github.com/intellistream/SuperBioAgent/releases/download/v0.1.1/SuperBioAgent-0.1.1-win-x64-setup.exe)**　[发布说明与校验文件](https://github.com/intellistream/SuperBioAgent/releases/tag/v0.1.1)　[使用指南](docs/SuperBioAgent-Quickstart.zh-CN.md)　[版本记录](CHANGELOG.md)　[项目官网](https://lab.sage.org.ai/SuperBioAgent/)　[自动检查和发布](#自动检查和发布)

![工作台和九项分析工具](docs/screenshots/workbench.png)

## 开始使用

1. 下载安装包，按[使用指南](docs/SuperBioAgent-Quickstart.zh-CN.md)核对 SHA-256。退出已运行的旧版后双击安装。此版本未进行代码签名，Windows 可能显示“未知发布者”。
2. 在「工作台」点击「快速开始」查看三维参考结构，或进入「序列表征」。首次进入时已选中随软件安装的 RNA-FM 描述文件。保留默认参数，点击「开始分析」。
3. 在「执行流程」观察当前节点。任务结束后可查看「分析结果」、放大图表，或导出 JSON 和 CSV。最近的工作可在「任务记录」中找到。
4. 在「偏好设置」选择晴空、深空、薄荷、鸢尾或跟随系统。按 Ctrl + K 搜索，Ctrl + Enter 提交，Ctrl + J 开关 AI 助手，F11 切换全屏。

> 九项分析均可断网使用，当前由本机生成演示结果，尚未接入 Scientist-vLLM 推理后端。安装包包含模型描述文件、字体、图表和参考数据，不包含模型权重。结果与计时仅供展示，不能用于科研结论、临床决策或性能评定。AI 助手独立连接用户配置的真实服务，需另行配置。

| 执行中的流程图 | 分析结果与右侧 AI 助手 |
| --- | --- |
| ![RNA-FM 序列表征的当前阶段和进度](docs/screenshots/workflow.png) | ![分析结果和使用本机测试服务的对话](docs/screenshots/chat.png) |

## 工具与任务来源

上游研究如何让不同科学模型共享推理运行时，同时维持各自的计算语义。选取任务时参考了[上游快照 27a669a](https://github.com/vLLM-HUST/scientist-lightweight-vllm/tree/27a669a3ebf006025257008c85ea8a856e5c1d51)的历史目录、能力审计和当时的实验包。历史目录含 68 个模型条目、157 项任务登记，另有 19 个代表模型的 74 项能力审计。各项口径与证据见[上游任务分析](docs/UPSTREAM.zh-CN.md)。

| 分析工具 | 首次使用的配置 | 页面交互 |
| --- | --- | --- |
| 序列表征 | RNA-FM | 输入单条序列或导入 FASTA，切换整体与逐位置向量。普通文本入口在「使用指南 → 打开文本示例」 |
| 序列生成 | ProGen2 | 选择抽象符号前缀和长度，观察逐步回放 |
| 序列评分 | ProGen2 | 用曲线对照两组示例的逐位置分数与均值 |
| 掩码预测 | ESM-2 | 点选位置和候选数，查看分布 |
| 接触图预测 | ESM-2 | 调整阈值，用鼠标或方向键读取矩阵 |
| 蛋白质折叠 | ESMFold | 旋转和缩放 1UBQ 或 1EMA 的公开参考结构 |
| 单细胞表征 | scGPT | 调整样本数，按群体筛选合成散点 |
| 分子对接 | DynamicBind | 在虚构几何场景中切换三维姿态 |
| 性能对比 | ESM-2 | 对照批量与延迟。独立的并发回放展示乱序返回和部分取消 |

<details>
<summary>查看三维结构、单细胞投影与并发时间轴</summary>

| 三维结构 | 单细胞投影 |
| --- | --- |
| ![绿色荧光蛋白的三维参考结构](docs/screenshots/fold.png) | ![深空主题下的单细胞分组](docs/screenshots/cells.png) |

![并发回放中的请求与调用关系](docs/screenshots/replay.png)

</details>

## 模型库

- 「本地文件」管理 16 份[随软件安装的配置](resources/models)与自行导入的文件。「历史目录」用于检索上游资料。两者的范围不同。
- 点击「打开文件」或拖放单个 `.sba-model.json` 到模型卡片。可基于[示例描述文件](tests/fixtures/rna-lab.sba-model.json)修改名称、版本与默认读出方式。采用 UTF-8 编码，最大 64 KB。[描述文件规范](src/shared/models/manifest.ts)会校验模型类型、输入类型、支持的页面和参数。
- 对 `.safetensors`、`.onnx`、`.pt`、`.pth`、`.bin` 仅登记本地文件位置、大小、修改时间及用户确认的兼容配置。程序不会读取权重内容、执行代码或上传这些文件。移动或替换文件后请重新导入。移除登记不会删除源文件。

<details>
<summary>查看文件导入与模型库</summary>

| 打开模型文件 | 模型库 |
| --- | --- |
| ![序列表征的模型文件与参数](docs/screenshots/embedding.png) | ![本地文件、模型类型和适用工具](docs/screenshots/models.png) |

</details>

## 对话与数据

在「偏好设置 → AI 服务」输入服务名称、模型名称、Base URL 和可选的 API Key。支持兼容 Chat Completions 的 HTTPS 接口及本机 HTTP。填入服务的 API 根路径或完整的 `/chat/completions` 地址。支持多组服务、连接测试、流式输出、Markdown、复制、停止、重新生成与历史会话。上图对话来自本机测试接口。

应用不启动网站或 HTTP 监听器。分析工作台通过 `sba://desktop` 加载内置资源。仅在用户主动测试连接或提交对话时向所选模型服务发送请求。不会自动附带分析输入、任务输出或模型文件。点击关于页链接会打开系统浏览器。

| 位于 `%APPDATA%\SuperBioAgent` 的文件 | 内容与保留方式 |
| --- | --- |
| `workspace-v1.json` | 偏好与最近 40 条任务，兼容 v0.1.0。退出时未完成的任务标为已中断。完成的本机结果可按原配置重建 |
| `models-v1.json` | 导入文件的本地路径、配置、文件标识及各工具的选择 |
| `ai-services-v1.json` | 服务地址和参数。密钥使用 Electron safeStorage 对接 Windows 加密保护，系统保护不可用时密钥仅保留在当前会话内 |
| `conversations-v1.json` | 最近 30 个会话，每个最多 60 轮。可在 AI 服务设置中单独关掉记录或清除对话 |

除受保护的密钥外，以上记录均为本机明文。请勿使用敏感数据。关闭历史保存会清空对应磁盘记录。手动导出的文件另行保管，JSON 包含分析输入。分析导出保留 `offline-simulation` 来源标记。卸载会保留用户配置。

## 项目网站

[网站入口](docs/index.html)与桌面程序分开维护。本地双击 `docs/index.html` 即可查看中英文介绍、实际界面截图、前后端架构与常见问题。页面使用相对路径，不依赖外部字体、分析服务或 CDN。截图展示 v0.1.1 的中文界面。桌面源码和 Windows 安装包可直接访问。Scientist-vLLM 后端仓库另有访问权限要求。

- **离线预览**　双击源文件或用 Node.js 24 执行 `pnpm build:site`。两者共用[固定样例](docs/site-preview.js)，无需联网或安装桌面依赖。导出结果位于 `dist/site/`，可直接打开，也支持域名根目录和 `/SuperBioAgent/` 等子路径。
- **验证网站**　执行 `pnpm install --frozen-lockfile` 后运行 `pnpm test:site`。测试会重新导出网站，使用仅监听本机的临时服务和隔离浏览器检查导航、下载、语言、主题、离线打开与移动端布局。默认查找 Playwright Chromium、Chrome 或 Edge。可通过环境变量 `SITE_BROWSER` 选择 `chrome`、`msedge`、`firefox` 或 `webkit`。后两者需要先安装对应的 Playwright 浏览器。
- **维护内容**　中英文介绍和工具资料在 [index.html](docs/index.html)，样式在 [site.css](docs/site.css)，交互与导览文案在 [site.js](docs/site.js)。新增图片时同步[导出清单](scripts/build-site.mjs)和[素材说明](docs/ASSETS.zh-CN.md)。`data-release-text` 和 `data-release-link` 标记自动写入的字段。新增入口时同步[网站回归测试](tests/desktop/website.mjs)。历史截图、功能说明及其适用版本须单独审核。
- **核对正式版**　执行 `node scripts/build-site.mjs --release` 从 GitHub 读取最新正式版并回下载校验，随后用 `node tests/desktop/website.mjs` 检查这份产物。可设置环境变量 `EXPECTED_TAG` 指定预期标签。若遇 GitHub API 匿名限流，可使用本机已有的 `GH_TOKEN`。不要在此步骤运行 `pnpm test:site`，它会重新生成离线预览。

本地命令不会部署。GitHub Pages 只上传 `dist/site/`，校验用的 `dist/site-release.json`、预览脚本和安装包均不进入网站产物。

## 自动检查和发布

| 工作流 | 何时启动 | 完成的工作 |
| --- | --- | --- |
| [CI](https://github.com/intellistream/SuperBioAgent/actions/workflows/ci.yml) | 推送分支、创建或更新 PR、手动运行 | 在 Windows 上校验目录和类型，执行单元测试、格式检查、网站回归、桌面构建及 Electron 端到端测试 |
| [官网发布](https://github.com/intellistream/SuperBioAgent/actions/workflows/pages.yml) | Windows 正式发布通过校验、网站文件推送到 `main` 或从 `main` 手动运行 | 校验同一版的发布附件，生成静态页面并用 Chrome 检查，部署后复核[线上官网](https://lab.sage.org.ai/SuperBioAgent/)和下载地址 |
| [Windows 发布](https://github.com/intellistream/SuperBioAgent/actions/workflows/release.yml) | 新建并推送符合规则的 `v0.1.x` 标签，或手动运行 | 复用 CI，在独立 Windows 环境内打包、安装、测试和卸载。仅合规标签可发布 GitHub Release，发布后自动触发并等待官网验收 |

官网监听入口、样式、交互脚本、图片、截图、字体和许可，以及站点构建脚本和 Pages 工作流。单独修改 README 或桌面代码不会触发官网部署。具体范围见 [pages.yml](.github/workflows/pages.yml)。可在 Actions 中选择工作流，点击 **Run workflow**，使用 `main` 重新运行。

### Windows 版本流程

1. 在新版本变更中同步 `package.json`、README、使用指南、更新日志和关于页。更新日志的第一节用 `## v0.1.x` 或相应的版本链接。合入 `main` 后确认 CI 通过。
2. 在 Windows 发布工作流中选择 **main** 手动运行可做一次打包演练。下载本次运行的 `windows-x64` 工件做升级和历史数据检查。演练不会创建标签，也不会发布 Release。
3. 正式发布时，从已验证的主线提交创建下一个版本标签并单独推送。版本必须与 `package.json` 一致，且恰好比最新正式 Release 多一个修订号。只允许 `v0.1.x`。进入 `v0.2.0` 前须单独获得明确批准并同步更新发布规则。
4. 验证通过后，工作流会上传安装程序、中文指南、示例模型描述和 `SHA256SUMS.txt`，随后回下载核对。手动选择已有标签会执行同样的正式发布检查。遇到已发布的版本或中断的草稿，先核对发布页及运行日志，不要重写标签或覆盖旧附件。
5. 正式版回下载校验成功后，[Windows 发布流程](.github/workflows/release.yml)使用内置令牌调用 `main` 上的官网工作流并传入预期标签，跟踪对应的运行编号。打包演练、草稿和预发布都不会切换官网版本。

### 官网自动同步与重试

[构建脚本](scripts/site-release.mjs)从同一份正式 Release 读取标签、带版本的安装包地址、字节数和 SHA-256。脚本回下载附件，核对文件大小、`SHA256SUMS.txt` 及 GitHub 提供的摘要。安装包按 MiB 显示一位小数。中文和英文页面、安装指南、示例文件、下载弹窗及校验值复制操作共用同一份版本信息。网页加载时无需访问 GitHub API。

部署前会复查最新正式版本、附件标识和当前线上版本。缺失、冲突或降级会中止部署。部署后核对官网展示，并从公开下载地址重新读取安装包，比对实际大小和 SHA-256。Actions 运行摘要记录版本、下载地址、原始字节数和完整 SHA-256。

如果 Windows 已成功发布而官网同步失败，查看对应的 Pages 日志。排除网络或校验问题后，仅在[官网发布](https://github.com/intellistream/SuperBioAgent/actions/workflows/pages.yml)中从 `main` 运行 **Run workflow**。可填入原标签以避免误发另一版本，留空会重新校验最新正式版。不要重新打标签、覆盖附件或再次发布 Windows。

## 开发与后端接入

使用 Windows x64、Node.js 24 和 pnpm 11.25.0。依赖由锁文件固定。首次构建需下载开发工具，无需克隆上游仓库、安装 Python 或准备 GPU。

```powershell
git clone https://github.com/intellistream/SuperBioAgent.git
Set-Location SuperBioAgent
pnpm install --frozen-lockfile
pnpm dev
```

| 模块 | 职责 |
| --- | --- |
| [src/main](src/main) | 窗口与资源协议、IPC、任务队列、模型库、AI 服务和本地存储 |
| [src/main/providers](src/main/providers) | 分离分析执行接口、演示数据生成与对话网络请求 |
| [src/preload](src/preload) | 在隔离环境中暴露经过限定的桌面 API |
| [src/shared](src/shared) | 进程间契约、Zod 校验、模型描述与任务流程定义 |
| [src/renderer/src](src/renderer/src) | React 19 与 TypeScript 页面。features 组织工作台、历史、模型、对话和设置，tasks 按工具组织表单与结果，shared 复用图表、组件和主题 |
| [tests](tests) | 单元测试、Electron 桌面回归及独立样本。对话测试仅使用本机临时接口 |

接入真实分析服务时，从 [Provider 接口](src/main/providers/analysis.ts) 和 [任务协议](src/shared/contracts/tasks.ts) 对齐输入、任务状态、取消语义和输出格式。真实结果要独立持久化并标明来源。详见[建议接入顺序](docs/UPSTREAM.zh-CN.md#后端重构后的接入顺序)。

| 命令 | 用途 |
| --- | --- |
| `pnpm check` | 校验已批准目录、TypeScript、Vitest 和格式 |
| `pnpm build` | 构建 Electron 主进程、预加载桥和界面 |
| `pnpm test:e2e` | 用 Playwright 运行桌面测试，需先构建。可将 `$env:SBA_TEST_EXE` 设为已安装的程序路径 |
| `pnpm start` | 预览构建后的桌面应用 |
| `pnpm dist:win` | 构建 Windows x64 NSIS 安装包，输出至 `release/`，不会自动发布 |
| `pnpm assets` | 重新生成图标和第三方许可文件 |

目录变动须先按 [Agent.md](Agent.md) 汇报并取得人类明确批准。当前在 v0.1 系列内按修订号逐次递增，进入 v0.2.0 前须另行获得批准。

## 团队与致谢

在应用的[关于页](docs/screenshots/about.png)可以访问团队和成员的 GitHub 主页。

制作团队为 [IntelliStream](https://github.com/intellistream)，指导老师为[张书豪](https://github.com/ShuhaoZhangTony)。

项目参与人员包括 [Remygred](https://github.com/Remygred)、[Justin-75](https://github.com/Justin-75)、[Zixuan-0769](https://github.com/Zixuan-0769)、[XinYanLi-0725](https://github.com/XinYanLi-0725)、[healer-positive](https://github.com/healer-positive)、[KimmoZAG](https://github.com/KimmoZAG)。

[参考结构与图像来源](docs/ASSETS.zh-CN.md) · [第三方许可](docs/THIRD-PARTY-NOTICES.txt)
