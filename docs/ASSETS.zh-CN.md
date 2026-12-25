# 素材与数据来源

## 离线参考数据

- [1UBQ](https://www.rcsb.org/structure/1UBQ) 为泛素结构。来源为 Vijay-Kumar、Bugg 与 Cook 提交的 [PDB 数据](https://doi.org/10.2210/pdb1UBQ/pdb)。
- [1EMA](https://www.rcsb.org/structure/1EMA) 为绿色荧光蛋白结构。来源为 Ormö 等人提交的 [PDB 数据](https://doi.org/10.2210/pdb1EMA/pdb)。
- [RCSB PDB 使用说明](https://www.rcsb.org/pages/policies)列明档案数据适用 CC0。项目中只存储 A 链 Cα 参考点、编号和二级结构类型。1EMA 省略没有可用 Cα 的位置。编号不连续时断开绘制。带状视图使用插值和平滑。不能将其当作 ESMFold 或其他模型新产生的坐标。
- [上游分析](UPSTREAM.zh-CN.md)给出模型索引与演示案例的证据位置。应用仅使用模型名称、操作标识、状态和重新概括的分类。没有收录私有样本、上游运行脚本、模型权重、请求原文或私有服务地址。
- 图标标记在 `src/renderer/src/assets/logo.svg`。通过 `node scripts/icon.mjs` 生成多分辨率 Windows ICO。界面线性图标来自 Lucide。Inter 与 Noto Sans SC 字体随应用离线加载。各依赖的授权文字见 [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt)。

## 本机配置与截图

- [resources/models](../resources/models) 中的 16 份 JSON 描述由项目维护，内容是界面需要的类型、兼容工具及参数。版本号标识描述文件版本，不代表权重版本或已获得某个模型的再分发权。安装包未包含任何模型权重。
- [界面截图](screenshots) 来自 Windows 桌面程序，使用独立用户目录和内置数据。对话截图中标出的「本机测试服务」返回固定的排版测试内容，未使用真实账号、密钥或第三方付费模型。

## 插图

以下四张静态 PNG 使用内置 ImageGen 工具生成，没有用 CLI。它们随源码保存于 `src/renderer/src/assets/`，只作为装饰。界面文字、坐标、图表与交互均由代码绘制。

### structure.png

Use case: stylized-concept
Asset type: Ultra-wide cinematic header artwork, no words. 3:1 landscape panoramic composition.
Primary request: A single beautiful 3D folded protein ribbon diagram as a premium scientific product photograph. An intricately winding exquisite satin glass ribbon with several clearly defined rolled alpha helices, broad flat arrow sheets, thin curving loops, subtle fine hairline contours on the surface. Graded in luminous arctic cyan, deep electric azure, cornflower blue, soft periwinkle and just a few peach-coral pink tips. Exquisite, softly translucent materials, realistic subtle caustics and highlights, cool rim light, macro depth of field.
Composition: the entire protein is off-centre on the RIGHT two thirds, center at 73% x, in a dynamic diagonal from lower middle to upper right, flowing slightly beyond the top and bottom edges. Fills the height, stays recognizable even cropped vertically into a 4:1 banner. The left 40% is perfectly quiet, near-solid deep midnight indigo navy empty space for a future UI overlay. Misty rich cobalt underwater light behind the subject, very few softly defocused atmospheric glass particles. Polished restrained Apple keynote quality, physically based render, exceptionally crisp in foreground. No visible room or horizon.
Absolutely no typography, no logos, no interface, no charts or labels or frames, no DNA, no neon energy trails, no busy background.

### dna.png

Use case: stylized-concept. Asset type: a cinematic scientific header. Ultra wide 3:1 panoramic wallpaper artwork. Single image. No letters or text. Camera: photoreal physically based, sharp macro, shallow depth of field, translucent reflections and a gentle glow, exquisite modern Apple keynote quality. Composition: rich, quiet low-key lighting. Leave the entire left 42% almost solid dark color with zero detail for later typography. All detail with the main focus in the middle right (at 71% horizontally, middle vertically), also works if cropped down to a wider 4.5:1 banner. No title, graphics, elements of UI, charts, logo, digital HUD or borders. Main subject: A single remarkable DNA double helix twisting in a graceful diagonal from just below the bottom middle crossing the top right edge. Elegant fine translucent wavy violet-blue glass backbones joined by regularly spaced thin frosted multi-coloured lilac and coral base pair rods running between them, violet and soft salmon edge reflections, sculptural 3D details, flowing and powerful. Gradient from deep black aubergine on the left into glowing purple/violet layered studio background, very few soft tiny bokeh particles, impeccable glossy polish.

### cells.png

Use case: stylized-concept. Asset type: a cinematic scientific header. Ultra wide 3:1 panoramic wallpaper artwork. Single image. No letters or text. Camera: photoreal physically based, sharp macro, shallow depth of field, translucent reflections and a gentle glow, exquisite modern Apple keynote quality. Composition: rich, quiet low-key lighting. Leave the entire left 42% almost solid dark color with zero detail for later typography. All detail with the main focus in the middle right (at 71% horizontally, middle vertically), also works if cropped down to a wider 4.5:1 banner. No title, graphics, elements of UI, charts, logo, digital HUD or borders. Main subject: one beautiful enormous magnified spherical cell floating weightlessly and small companion cells in the far background on the right. Detailed translucent aqua membrane, central inner nucleus gently glowing turquoise-green with organic microscopic texture, fine glimmering granular organelles. Gleaming mint rim highlights. Behind them a very calm out of focus marine teal depth with very few micro particles. A soft gradient from deep dark petrol blue on the left into underwater emerald light on the right. Impeccable polished editorial science illustration.

### tasks.png

Use case: stylized-concept. Asset type: square sprite sheet of NINE 3D icon illustrations, in an EXACT 3 by 3 evenly spaced regular invisible grid on pure white #ffffff. The nine individual sculptures are separated by wide clean white margins, no actual borders or panels or rounded square backgrounds. The nine centers sit at 16.67%, 50%, 83.33% along each axis. Each icon occupies 70% of its own square grid cell, and must stay well inside. Keep every sculpture whole. Large, crisp, clear silhouettes. Consistent high-end glossy soft translucent glass, vibrant coloured cores, soft realistic reflections, depth, soft ambient occlusion, pristine bright studio lighting, gently elevated three-quarter view. Elegant contemporary Apple-like premium desktop software iconography. Sparse, no text or letterforms, no logo, numbers or decorations.
Top row from left to right: (1) a small tilted stylized cobalt blue and cyan DNA double helix with rungs; (2) a curving strand of violet glossy spheres of decreasing size streaming in an S curve with a four-point star at the tip; (3) turquoise green scalloped glass circular medallion with a white 3D check mark.
Middle row left to right: (4) three orange and peach slightly offset glass cubes in a row with a fourth floating cube about to snap in place; (5) an angled coral pink and ruby glass flat mosaic grid with bright and dim tiles, 5 rows 5 columns, like a heatmap; (6) a gorgeous tightly folded blue, turquoise and purple protein ribbon with curls, loops and arrow sheet, organic and scientific.
Bottom row left to right: (7) two translucent mint green and cyan round biological cells of different sizes, organic with darker nuclei inside; (8) small indigo, lilac and blue molecular ball and stick sculpture with shiny metal connecting sticks, 6 balls; (9) an ascending three-bar chart made of glossy amber and tangerine glass.
Strictly 9 distinct individual icon objects, perfectly even cells, pure solid white seamless background, little or no cast shadow. No letters or UI.
