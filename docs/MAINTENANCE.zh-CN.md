# SuperBioAgent 维护手册

[工程约定](../AGENTS.md) · [用户指南](SuperBioAgent-Quickstart.zh-CN.md) · [任务来源与后端接入](UPSTREAM.zh-CN.md) · [素材与数据来源](ASSETS.zh-CN.md) · [第三方许可](THIRD-PARTY-NOTICES.txt)

README 面向生信用户，保留主要用途、官网下载入口和团队信息。首次操作放在应用内的[使用指南](../src/renderer/src/features/help/Guide.tsx)。网站和发布操作在此维护，版本与目录审批以 [AGENTS.md](../AGENTS.md) 为准。

## 桌面开发

使用 Windows x64 或 macOS arm64、Node.js 24 和 `package.json` 指定的 pnpm。运行现有桌面端无需安装 Python、准备 GPU 或克隆上游仓库。

```powershell
git clone https://github.com/intellistream/SuperBioAgent.git
Set-Location SuperBioAgent
pnpm install --frozen-lockfile
pnpm dev
```

| 命令 | 用途 |
| --- | --- |
| `pnpm check` | 检查目录、类型、单元测试和格式 |
| `pnpm build`、`pnpm start` | 构建后预览桌面程序 |
| `pnpm test:e2e` | 构建后运行 Electron 回归。也可将 `$env:SBA_TEST_EXE` 设为已安装程序的路径 |
| `pnpm dist:win` | 在 `release/` 生成 Windows x64 安装包，不会发布到远程 |
| `pnpm dist:mac` | 在 Apple Silicon Mac 上生成 `release/SuperBioAgent-mac-arm64.dmg`，沿用项目原图标，临时签名，未经 Apple 公证 |
| `bash scripts/test-mac.sh` | 校验并挂载 DMG，复制应用后推出映像，检查架构、版本和签名，运行桌面回归并输出 macOS 发布附件 |
| `pnpm assets` | 重新生成图标和第三方许可文件 |

[分析服务接口](../src/main/providers/analysis.ts)与[任务协议](../src/shared/contracts/tasks.ts)定义输入、结果、状态和取消语义。接入真实服务前先核对[后端接入顺序](UPSTREAM.zh-CN.md#后端重构后的接入顺序)。真实结果应独立保存并注明来源。演示导出保留 `offline-simulation` 标记。

[内置配置](../resources/models)和用户导入文件使用同一份[模型描述规范](../src/shared/models/manifest.ts)。用[示例文件](../tests/fixtures/rna-lab.sba-model.json)测试导入和兼容性。对话测试使用[本机临时接口](../tests/desktop/loopback.ts)，不传递任务输入、结果或模型文件。

## 本地数据

Windows 用户数据位于 `%APPDATA%\SuperBioAgent`，macOS 位于 `~/Library/Application Support/SuperBioAgent`。除受保护的密钥外，以下记录均为明文。回归测试使用独立目录。卸载时保留用户数据，导出的 JSON 包含分析输入。

| 文件 | 内容与保留方式 |
| --- | --- |
| `workspace-v1.json` | 偏好与最近 40 条任务，兼容 v0.1.0。退出时未完成的任务标为已中断 |
| `models-v1.json` | 文件路径、配置、文件标识和各工具的选择。移除登记保留源文件 |
| `ai-services-v1.json` | 服务地址和参数。密钥通过 Electron safeStorage 交给操作系统保护，系统保护不可用时仅在当前会话有效 |
| `conversations-v1.json` | 最近 30 个会话，每个最多 60 轮。关闭保存时清除对应的磁盘记录 |

## 官网维护

首页和页尾的两个平台入口分别展示本平台的安装包大小、校验值和安装步骤。正式构建只读取同一正式版本的附件。旧版未提供 DMG 时保留 Windows 入口，DMG 与校验清单不一致时停止部署。文件预览使用 `docs/site-preview.js`，正式构建会移除预览脚本。

- **内容与素材**　修改[页面](index.html)、[样式](site.css)或[交互脚本](site.js)。新增图片同步[导出清单](../scripts/build-site.mjs)和[素材说明](ASSETS.zh-CN.md)。当前版本字段使用 `data-release-text` 和 `data-release-link`，新增入口时更新[浏览器测试](../tests/desktop/website.mjs)。历史截图及功能说明单独核实。
- **离线预览**　直接打开 `docs/index.html` 或运行 `pnpm build:site`，两者共用[离线样例](site-preview.js)。`pnpm test:site` 会重建预览并使用隔离浏览器检查。可用 `SITE_BROWSER` 指定 `chrome`、`msedge`、`firefox` 或 `webkit`。
- **正式版核对**　运行 `node scripts/build-site.mjs --release`，然后用 `node tests/desktop/website.mjs` 测试同一份产物。测试期间避免运行会覆盖产物的 `pnpm test:site`。可设置 `EXPECTED_TAG` 核对预期版本。若 GitHub API 匿名请求限流，可使用环境中已有的 `GH_TOKEN`。
- **部署范围**　本地命令不部署。Pages 只上传 `dist/site/`，校验用的 `dist/site-release.json`、预览脚本和安装包留在站点之外。

## 发布与重试

1. 更新 `package.json`、关于页和[使用指南](SuperBioAgent-Quickstart.zh-CN.md)，核对版本号和安装包文件名。README 的 Windows 入口指向官网，macOS 入口使用最新正式版的固定文件名。首次包含 DMG 的正式版本发布后，macOS 链接才会生效。合入主线后确认 [CI](../.github/workflows/ci.yml) 通过。
2. 从 `main` 手动运行 [桌面发布](https://github.com/intellistream/SuperBioAgent/actions/workflows/release.yml)可演练打包。用 `windows-x64` 和 `macos-arm64` 工件验证安装和升级。演练不会创建标签或发布正式版。
3. 获准正式发布后，从已验证的主线提交创建并单独推送下一修订版标签。[发布工作流](../.github/workflows/release.yml)核对历史、版本和附件，自动生成安装说明与 SHA-256。GitHub 根据上一正式标签和新标签生成变更说明。没有合入的 PR 时，变更部分可能只有版本对比链接。工作流在发布后回下载比对，随后自动触发 `main` 的官网部署并等待验收。历史版本见 [Releases](https://github.com/intellistream/SuperBioAgent/releases)。
4. [官网工作流](../.github/workflows/pages.yml)也会在网站文件合入 `main` 时运行。按[官网同步规则](../AGENTS.md#官网发布信息同步)复核正式版本、安装包地址、大小和 SHA-256。分别检查 Windows、macOS 和 Pages 的运行摘要。
5. 如果正式版已经发布而官网同步失败，先检查日志和[校验脚本](../scripts/site-release.mjs)。排除问题后，仅从 [Pages 工作流](https://github.com/intellistream/SuperBioAgent/actions/workflows/pages.yml)选择 `main` 运行 **Run workflow**。`expected_tag` 可填入预期版本，留空则校验最新正式版。不要重打标签、覆盖附件或重发 Windows 安装包。
