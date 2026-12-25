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

## 配套网站

- [项目网站](index.html)的品牌标识 [site-logo.svg](site-logo.svg) 与桌面图标同源。[inter-latin.woff2](inter-latin.woff2) 来自锁定的 `@fontsource-variable/inter`。线性图标来自 Lucide，Windows 与 GitHub 标记仅用于指示适用平台和链接目的地。依赖许可见 [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt)。
- [site-night.webp](site-night.webp) 使用上文 `dna.png` 的画面，转为 WebP 用于深色主题和页面底部。所有截图来自 v0.1.1 Windows 桌面程序的独立测试环境。[screenshots](screenshots) 中的九项工具截图与六步导览共用一张序列表征结果图，网站共使用 14 张截图。
- 以下三张新增插图使用内置 ImageGen 生成后编码为 WebP。站点文件分别为 `docs/site-helix.webp`、`docs/site-desktop.webp` 和 `docs/site-runtime.webp`。后两张保留透明背景。它们是装饰插图，不能用来解释模型输出或具体分子结构。下文记录实际生成提示词。

### site-helix.webp

```text
Use case: stylized-concept
Asset type: edge-to-edge right-hand artwork for a premium scientific software landing page. Pure artwork, NO typography, NO logo, NO interface.
Create a breathtaking macro 3D product render of a single large translucent DNA double helix, floating diagonally upwards from lower LEFT to upper RIGHT. A sculptural dynamic, gently bent helix, fluid and luminous. Two optically clear, smoothly bevelled, broad glass ribbon backbones intertwine around slender, evenly spaced, straight cylindrical glass rungs. Give the backbones believable thickness and detail with very delicate flowing parallel filaments inside the glass, and tapering tips in the distance. Art directed color gradient along the helix from ice cyan to rich electric cobalt blue through periwinkle to delicate violet. Clear glinting caustics, vibrant blue edges, brilliant white highlights. A scattering of tiny glass droplets, a few levitating glossy blue and clear spheres and very delicate out-of-focus molecular ball-and-stick clusters in the background at different depths enhance the scale; keep the image elegant and serene. Large-format tech keynote imagery, meticulous optical quality, realistic reflections and refraction. Bright cool, luminous airy white studio backdrop with a very subtle pale powder blue and lavender glow, NO dark areas or horizon.
Landscape 3:2 composition. The helix is the hero, fully occupying most of the artwork. Its central 1.5 turns are crisp and close to the viewer on the central-right, with the ends curving into soft focus toward the bottom-left and upper-right edges. Leave the upper left corner completely airy and near white. Soft depth of field. No visible text, labels, UI, watermark or border.
```

### site-desktop.webp

```text
Use case: stylized-concept
Asset type: a single isolated 3D spot illustration with a TRUE transparent background for a premium software product website. Square 1:1 artwork.
Create a jewel-like 3D glass icon representing a desktop software frontend. Three layered floating rounded-rectangle application windows tilted in 3/4 perspective, gently hovering one behind the other, like a fanned stack of three sleek UI panels. The FRONT window is dominant facing slightly to the left, larger/nearer at its LEFT edge, top edges recede upward toward the right. A frosted very pale icy aqua-white pane with a fine clear glossy rim, a vivid azure blue thin titlebar with three tiny white circles, a subtle translucent cool-blue sidebar with three short horizontal lines, and a sculptural electric blue smooth two-peak area chart on the main pane with one line curving up to a single highlighted data point, a couple of unobtrusive small abstract data marks. The two slim, offset panes behind are translucent sapphire blue and cyan glass, just their distinct overlapping edges peeking above and to the right. Very simple large shapes. The entire stack has elegant optical depth, glossy translucent saturated cobalt edges, pale sky-blue highlights and realistic refraction. High-end minimalist 3D rendering, bright diffuse studio softboxes, luminous. Closely frame the centered object with all corners in view. Fills most of frame. Transparent outside of the object. No other objects. No labels, letters, numbers, actual text, logo, stand, pedestal, scenery, floor, graphic backdrop, cast shadows, border, or watermark.
```

### site-runtime.webp

```text
Use case: stylized-concept
Asset type: a single isolated 3D spot illustration with a TRUE transparent background for a premium software product website. Square 1:1 artwork.
Create a jewel-like 3D glass icon representing a scientific inference backend. A floating stack of THREE separate, thick, rounded-square compute layers. Each layer is like a glossy wide flat chip with softly bevelled polished edges, translucent and luminous. A simple elegant server stack. Spacious even air gaps between the three layers. Isometric 3/4 perspective from above, horizontal layers, front corner near bottom center. The top layer is frosted very pale lavender-white glass with a minimal embossed violet chip glyph at center, a rounded square with short pins on 4 sides and a small central inset. The middle layer is iridescent light periwinkle and the bottom layer is rich violet amethyst purple glass. Tiny rows of white LED dots near the left front edges. Violet, lilac and iridescent blue highlights. Very simple large shapes. Elegant optical depth, glossy translucent saturated edges, pearly highlights and realistic refraction. High-end minimalist 3D rendering, bright diffuse studio softboxes. Closely frame the centered object with all corners in view, filling most of frame. Transparent outside of the object. No other objects. No labels, letters, numbers, text, logos, stands, pedestals, floor, background shapes, graphic backdrop, cast shadow on ground, border, or watermark.
```
