# SuperBioAgent 开发约定

本文件是全仓库统一的 Agent 约定。开始工作前完整阅读本文，检查当前分支、工作区和用户已有变更，再阅读相关代码。遵守用户当前的明确指示。

将用户反复强调或明确确认的长期设计准则归纳到本文。具体版本改动由 GitHub Releases 记录。区分长期准则与单次任务要求，避免将临时做法变成永久限制。

## 目录变更须先获得人类确认

1. 任何新增、删除、重命名、移动受版本管理的目录，跨目录移动文件或调整层次与模块归属的变更，都要**先报告，等待人类明确确认后再执行**。不要先创建空目录、先迁移一部分或先更新允许清单。已批准范围内的常规文件编辑、同层文件增删无需重复申请。构建缓存、安装产物、测试输出和本机用户数据不属于仓库目录。
2. 报告要列出目的、原路径与目标路径、涉及的入口和调用方、兼容性风险、验证与回滚方案。明确获得该范围批准后才迁移，先前同意其他任务、沉默或超时都不构成授权。
3. 执行中发现需要改变已批准方案时，暂停超出范围的工作，说明差异并再次等待确认。调整本文件中的审批或发布规则前，也应先征得人类同意。
4. 经批准迁移后同步更新下方清单、相关脚本和文档，运行 `pnpm check:structure` 并检查 `git diff --name-status`（含暂存区）。脚本用于发现清单外的目录，不能替代人类批准或人工审查文件移动。

## 按模块读取资料

本文规定全仓库规则。`.agent/` 按模块补充代码入口、容易遗漏的行为和验证方法。改动前按下表打开相关文件。涉及多个模块时逐一核对，例如修改模型导入界面时读 `desktop.md` 和 `models.md`。

| 要做的工作 | 先读 |
| --- | --- |
| 桌面窗口、导航、主题、快捷键、任务界面与图表 | [desktop.md](.agent/desktop.md) |
| 任务协议、队列、进度、结果、导出或后端接入 | [analysis.md](.agent/analysis.md) |
| 模型描述文件、默认选择、导入与登记 | [models.md](.agent/models.md) |
| AI 助手、服务配置、密钥、对话历史与流式回复 | [chat.md](.agent/chat.md) |
| 官网内容、素材、下载入口、构建与 Pages | [website.md](.agent/website.md) |
| Windows CI、安装包、版本校验与发布排障 | [ci-release.md](.agent/ci-release.md) |
| 重制桌面或官网插图时查找原始提示词 | [asset-prompts.md](.agent/asset-prompts.md) |

- `docs/` 中的文档供用户和维护者独立阅读，保留操作说明、来源和许可。不要在其中写入 Agent 指令、原始提示词或指向 Agent 资料的链接。
- 模块约定随代码更新到对应的 `.agent/` 文件，保留指向实现和测试的相对链接。不要重复全局规则或记录单次对话、凭据与本机私有信息。

## 开发提示词模板

**开始任务**　“请先读 AGENTS.md 并检查 Git 状态，复述目标、约束及验收方式。按索引读取相关模块资料并核对代码。若涉及目录层级变动，先按以下模板汇报并等待我的明确确认。保持其他工作不受影响。”

**目录审批**　“拟变更 [原路径 → 新路径]，原因 [具体问题]。影响 [入口、引用、数据与发布]。验证 [检查与测试]。回滚 [方法]。请确认是否批准这份清单。未获得批准前不会变更层级。”

**完成任务**　“汇总实际修改、验证结果、未验证项目及原因、需留意的兼容性和数据影响。如已授权发布，给出提交、版本、下载链接及校验结果。”

## 产品与设计准则

- 面向生物信息学用户。以可安装的 Windows 桌面程序交付分析工具，保持前后端分离。内置示例、图表和参考数据应能断网使用。官网介绍前后端并分发最新版，首次操作引导放在应用内。
- 界面参考 Apple 的设计风格。保持清晰的内容层次、统一的间距和克制的动效。沿用四套主题和跟随系统选项，兼顾键盘操作、焦点状态、减少动态效果、紧凑窗口和 Windows 缩放。
- 按分析任务设计独立页面，让输入、参数、流程图与结果可视化对应实际任务。提交后展示当前环节，保留进度、取消与重试。后端接入前用本机模拟执行过程，清楚说明结果来源。
- 分析工具默认选中兼容的随附模型描述文件，例如序列表征默认使用 RNA-FM。支持打开文件、拖入文件和从模型库选择。界面显示实际模型名称。避免“演示模型”“结果预览”等占位文案，以及常驻的“离线演示”提示和虚假登录状态。演示控制项集中在偏好设置中。
- 右侧 AI 助手由用户配置服务地址、模型与密钥。应用内保留「开始使用」、可运行的示例、帮助和团队信息。「关于」页提供制作团队、指导老师与参与人员的主页链接。
- README 用简短的生信场景说明功能，保留官网下载入口、必要的结果适用范围、界面截图及团队致谢。教程放在应用内，维护手册说明开发环境、发布和重试操作，后端接入步骤放在分析模块资料中。来源和许可单独维护。

## 工程边界

开发环境、本地数据、官网操作和发布流程见[维护手册](docs/MAINTENANCE.zh-CN.md)。

- 主进程的 app 管理窗口与协议，ipc 校验调用来源和载荷，services 负责业务，providers 隔离外部或本地执行，storage 管理数据与密钥。preload 只暴露逐项授权的 API。renderer 禁止直接访问 Node、任意文件与网络。shared 不依赖 React、Electron 或主进程。
- 页面按 features 划分。各任务的表单与输出放在 tasks 的对应目录。通用 UI、图表和主题分别归入 shared/ui、shared/charts、shared/styles。共享协议在 src/shared/contracts，模型约定在 src/shared/models，任务配置在 src/shared/tasks。
- React 组件用 PascalCase，函数和变量用 camelCase。TypeScript 使用严格模式和可辨识联合。新增依赖先评估维护状态、体积、许可证及替代方案。使用 pnpm 与锁文件，勿手工修改生成代码和锁文件。
- 优先使用主题变量定义颜色。保持渲染层与分析服务的契约独立，界面可以在后端重构期间继续使用。
- resources/models 存放随安装包分发并校验的模型描述文件。导入数据不得执行任何代码。模拟结果与真实服务结果必须可区分，禁止在远端失败时以本地合成数据冒充服务返回。改动持久化格式时保留旧版本读取和迁移测试。
- 对话服务和分析服务互相独立。仅向用户配置的服务发送用户主动提交的对话。禁止把 API Key 写入日志、前端状态快照、任务记录、测试夹具、导出文件或仓库。在系统保护不可用时只保留会话密钥。外部链接限经过确认的固定地址。
- 文档使用简明中文，界面术语与文档保持一致。改动随附资源或运行时依赖时更新来源和第三方声明。

## 校验与发布

- 使用 Node.js 24 和仓库指定的 pnpm。依次执行 `pnpm install --frozen-lockfile`、`pnpm check`、`pnpm build`、`pnpm test:e2e`。对功能变更补充单元和桌面测试。使用隔离目录，禁止用真实用户数据和密钥做回归。
- 小步提交，写清变更目的。提交前核对 diff、凭据、临时文件及产物。未授权时不推送和发布。不覆盖他人提交、已有标签或历史 Release。
- 当前为 v0.1 系列。每次正式迭代只增加一个修订号，例如 v0.1.0 → v0.1.1 → v0.1.2。**进入 v0.2.0 之前必须单独取得用户明确批准**。不得以预发布、分支或跳过版本规避审批。
- 打包用 `pnpm dist:win`。核对 package.json、关于页面、安装包、使用指南、Git 标签和 Releases。验证全新安装、升级与历史记录、离线分析、可选 AI 服务、卸载和 SHA-256。发布后检查远端提交、标签与回下载文件。

### 官网发布信息同步

1. **以正式发布为准。** 只有通过发布校验的本仓库正式 GitHub Release 才能更新官网当前版本。沿用现有版本审批规则。开发分支、仅修改 `package.json`、打包演练、草稿和预发布均不得切换官网版本。
2. **一次取齐四项信息。** 从同一 Release 中精确匹配唯一的 `SuperBioAgent-{版本号}-win-x64-setup.exe`。按下表生成一份版本清单，禁止分别手填、混用不同版本或使用会随时间变化的安装包链接。

   | 官网字段 | 数据来源及校验 |
   | --- | --- |
   | 版本号 | 使用正式 Release 的 `tag_name`，并核对标签和安装包文件名中的版本一致。 |
   | 下载链接 | 使用该安装包的 `browser_download_url`，核对仓库、版本和完整文件名。 |
   | 安装包大小 | 使用附件的 `size`，与实际文件字节数核对。以字节保留原值，页面按 1 MiB = 1,048,576 字节换算，显示一位小数。 |
   | SHA-256 | 对回下载的安装包计算 SHA-256，核对同一 Release 的 `SHA256SUMS.txt` 中唯一同名记录。若 GitHub 提供摘要，也须一致。页面展示和复制均使用完整的 64 位小写十六进制值。 |

3. **所有入口共用同一份清单。** 在构建时写入中英文页面的版本标识、全部下载按钮、下载弹窗、安装包大小、校验值及复制操作。指向当前版的发布说明、快速入门及示例附件链接也随版本更新。历史记录及特定版本的功能说明须单独核实，禁止全局替换版本字符串。访问网页时无需调用 GitHub API。
4. **验证通过才部署。** 正式发布完成回下载校验后自动触发官网构建。常规官网更新和手动重跑也须校验发布数据。测试与部署使用同一份构建产物。部署前复核当前正式版本，旧任务不得覆盖新版本。
5. **异常必须可见、可重试。** 取数失败、附件缺失或重复、标签不符、大小或摘要不一致时停止部署，保留现有官网并在 Actions 标明原因。部署后重查线上四项信息及下载可用性。若线上验收失败，报告官网同步失败并优先重试官网流程，必要时恢复上一份已验证网站产物。不得为修复官网而重发安装包或覆盖已有标签。
6. **完成时给出证据。** 分别报告 Windows 发布和官网部署结果，列出正式版本、下载地址、精确字节数、完整 SHA-256、官网地址及对应的 Actions 运行链接。仅触发部署不能算作已上线。

## 已批准目录

根目录保留工程配置、README.md 和 AGENTS.md。以下路径以仓库根目录为基准。

```directories
.agent
.github
.github/workflows
build
docs
docs/screenshots
resources
resources/models
scripts
src
src/main
src/main/app
src/main/ipc
src/main/services
src/main/providers
src/main/storage
src/preload
src/shared
src/shared/contracts
src/shared/models
src/shared/tasks
src/renderer
src/renderer/src
src/renderer/src/app
src/renderer/src/assets
src/renderer/src/features
src/renderer/src/features/home
src/renderer/src/features/workspace
src/renderer/src/features/history
src/renderer/src/features/models
src/renderer/src/features/chat
src/renderer/src/features/settings
src/renderer/src/features/help
src/renderer/src/features/about
src/renderer/src/tasks
src/renderer/src/tasks/embedding
src/renderer/src/tasks/generation
src/renderer/src/tasks/scoring
src/renderer/src/tasks/mask
src/renderer/src/tasks/contact
src/renderer/src/tasks/fold
src/renderer/src/tasks/cell
src/renderer/src/tasks/dock
src/renderer/src/tasks/benchmark
src/renderer/src/shared
src/renderer/src/shared/ui
src/renderer/src/shared/charts
src/renderer/src/shared/styles
tests
tests/unit
tests/desktop
tests/fixtures
```
