# SuperBioAgent 开发约定

适用整个仓库。2026-12-25 已确认 v0.1.1 的目录方案、模型描述文件方案及版本边界。后续任务开始时阅读本文件和相关代码，先检查工作区、当前分支及用户已有变更。遵守人类当前的明确指示。

## 目录变更须先获得人类确认

1. 任何新增、删除、重命名、移动受版本管理的目录，跨目录移动文件或调整层次与模块归属的变更，都要**先报告，等待人类明确确认后再执行**。不要先创建空目录、先迁移一部分或先更新允许清单。已批准范围内的常规文件编辑、同层文件增删无需重复申请。构建缓存、安装产物、测试输出和本机用户数据不属于仓库目录。
2. 报告要列出目的、原路径与目标路径、涉及的入口和调用方、兼容性风险、验证与回滚方案。明确获得该范围批准后才迁移，先前同意其他任务、沉默或超时都不构成授权。
3. 执行中发现需要改变已批准方案时，暂停超出范围的工作，说明差异并再次等待确认。涉及本文、AGENTS.md 的审批或发布规则调整，也应先征得人类同意。
4. 经批准迁移后同步更新下方清单、相关脚本和文档，运行 `pnpm check:structure` 并检查 `git diff --name-status`（含暂存区）。脚本用于发现清单外的目录，不能替代人类批准或人工审查文件移动。

## 开发提示词模板

**开始任务**　“请先读 Agent.md 和 git 状态，复述目标、约束及验收方式。定位职责所属模块。若涉及目录层级变动，先按以下模板汇报并等待我的明确确认。保持其他工作不受影响。”

**目录审批**　“拟变更 [原路径 → 新路径]，原因 [具体问题]。影响 [入口、引用、数据与发布]。验证 [检查与测试]。回滚 [方法]。请确认是否批准这份清单。未获得批准前不会变更层级。”

**完成任务**　“汇总实际修改、验证结果、未验证项目及原因、需留意的兼容性和数据影响。如已授权发布，给出提交、版本、下载链接及校验结果。”

## 工程边界

- 主进程的 app 管理窗口与协议，ipc 校验调用来源和载荷，services 负责业务，providers 隔离外部或本地执行，storage 管理数据与密钥。preload 只暴露逐项授权的 API。renderer 禁止直接访问 Node、任意文件与网络。shared 不依赖 React、Electron 或主进程。
- 页面按 features 划分。各任务的表单与输出放在 tasks 的对应目录。通用 UI、图表和主题分别归入 shared/ui、shared/charts、shared/styles。共享协议在 src/shared/contracts，模型约定在 src/shared/models，任务配置在 src/shared/tasks。
- React 组件用 PascalCase，函数和变量用 camelCase。TypeScript 使用严格模式和可辨识联合。新增依赖先评估维护状态、体积、许可证及替代方案。使用 pnpm 与锁文件，勿手工修改生成代码和锁文件。
- 沿用四套主题和系统外观，颜色优先用主题变量。保证键盘导航、焦点状态、减少动态效果、紧凑窗口和 Windows 缩放可用。分析页保留可操作的进度、取消和重试。
- resources/models 存放随安装包分发并校验的模型描述文件。导入数据不得执行任何代码。模拟结果与真实服务结果必须可区分，禁止在远端失败时以本地合成数据冒充服务返回。改动持久化格式时保留旧版本读取和迁移测试。
- 对话服务和分析服务互相独立。仅向用户配置的服务发送用户主动提交的对话。禁止把 API Key 写入日志、前端状态快照、任务记录、测试夹具、导出文件或仓库。在系统保护不可用时只保留会话密钥。外部链接限经过确认的固定地址。
- 文档使用简明中文，界面术语与文档保持一致。改动随附资源或运行时依赖时更新来源和第三方声明。

## 校验与发布

- 使用 Node.js 24 和仓库指定的 pnpm。依次执行 `pnpm install --frozen-lockfile`、`pnpm check`、`pnpm build`、`pnpm test:e2e`。对功能变更补充单元和桌面测试。使用隔离目录，禁止用真实用户数据和密钥做回归。
- 小步提交，写清变更目的。提交前核对 diff、凭据、临时文件及产物。未授权时不推送和发布。不覆盖他人提交、已有标签或历史 Release。
- 当前为 v0.1 系列。每次正式迭代只增加一个修订号，例如 v0.1.0 → v0.1.1 → v0.1.2。**进入 v0.2.0 之前必须单独取得用户明确批准**。不得以预发布、分支或跳过版本规避审批。
- 打包用 `pnpm dist:win`。核对 package.json、关于页面、安装包、更新日志、Git 标签和 Releases。验证全新安装、升级与历史记录、离线分析、可选 AI 服务、卸载和 SHA-256。发布后检查远端提交、标签与回下载文件。

## 已批准目录

根目录保留工程配置、README、CHANGELOG 和两份 Agent 入口文件。以下路径以仓库根目录为基准。

```directories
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
