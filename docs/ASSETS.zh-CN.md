# 素材与数据来源

## 离线参考数据

- [1UBQ](https://www.rcsb.org/structure/1UBQ) 为泛素结构。来源为 Vijay-Kumar、Bugg 与 Cook 提交的 [PDB 数据](https://doi.org/10.2210/pdb1UBQ/pdb)。
- [1EMA](https://www.rcsb.org/structure/1EMA) 为绿色荧光蛋白结构。来源为 Ormö 等人提交的 [PDB 数据](https://doi.org/10.2210/pdb1EMA/pdb)。
- [RCSB PDB 使用说明](https://www.rcsb.org/pages/policies)列明档案数据适用 CC0。项目中只存储 A 链 Cα 参考点、编号和二级结构类型。1EMA 省略没有可用 Cα 的位置。编号不连续时断开绘制。带状视图使用插值和平滑。不能将其当作 ESMFold 或其他模型新产生的坐标。
- [上游分析](UPSTREAM.zh-CN.md)给出模型索引与演示案例的证据位置。应用仅使用模型名称、操作标识、状态和重新概括的分类。没有收录私有样本、上游运行脚本、模型权重、请求原文或私有服务地址。
- 图标标记在 `src/renderer/src/assets/logo.svg`。Windows 应用图标由该标记生成。界面线性图标来自 Lucide。Inter 与 Noto Sans SC 字体随应用离线加载。各依赖的授权文字见 [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt)。

## 本机配置与截图

- [resources/models](../resources/models) 中的 16 份 JSON 描述由项目维护，内容是界面需要的类型、兼容工具及参数。版本号标识描述文件版本，不代表权重版本或已获得某个模型的再分发权。安装包未包含任何模型权重。
- [界面截图](screenshots) 来自 Windows 桌面程序，使用独立用户目录和内置数据。对话截图中标出的「本机测试服务」返回固定的排版测试内容，未使用真实账号、密钥或第三方付费模型。

## 桌面插图

以下四张插图由 ImageGen 生成，保存在[桌面素材目录](../src/renderer/src/assets)。它们只用于界面装饰。文字、坐标、图表和交互均由程序绘制。

| 图片 | 用途 |
| --- | --- |
| [structure.png](../src/renderer/src/assets/structure.png) | 蛋白质飘带横幅 |
| [dna.png](../src/renderer/src/assets/dna.png) | DNA 双螺旋横幅 |
| [cells.png](../src/renderer/src/assets/cells.png) | 细胞主题横幅 |
| [tasks.png](../src/renderer/src/assets/tasks.png) | 九项分析工具的图标 |

## 配套网站

- [项目网站](index.html)的品牌标识 [site-logo.svg](site-logo.svg) 与桌面图标同源。[inter-latin.woff2](inter-latin.woff2) 来自锁定的 `@fontsource-variable/inter`。线性图标来自 Lucide，Windows 与 GitHub 标记仅用于指示适用平台和链接目的地。依赖许可见 [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt)。
- [site-night.webp](site-night.webp) 使用上文 `dna.png` 的画面，转为 WebP 用于深色主题和页面底部。所有截图来自 v0.1.1 Windows 桌面程序的独立测试环境。[screenshots](screenshots) 中的九项工具截图与六步导览共用一张序列表征结果图，网站共使用 14 张截图。
- [site-helix.webp](site-helix.webp)、[site-desktop.webp](site-desktop.webp) 和 [site-runtime.webp](site-runtime.webp) 由 ImageGen 生成后转为 WebP，后两张保留透明背景。它们用于说明项目主题和前后端分工，不代表具体分子结构或模型输出。
