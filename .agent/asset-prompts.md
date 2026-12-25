# 插图原始提示词

以下文字按文件名归档，仅在重制相应插图时使用。素材来源和用途见[素材说明](../docs/ASSETS.zh-CN.md)。

## 桌面端

目标目录为 [src/renderer/src/assets](../src/renderer/src/assets)。横幅要给左侧界面文字留出空间。`tasks.png` 是一张九宫格图，调整前核对[图标映射](../src/renderer/src/shared/ui/elements.tsx)。

### structure.png

```text
Use case: stylized-concept
Asset type: Ultra-wide cinematic header artwork, no words. 3:1 landscape panoramic composition.
Primary request: A single beautiful 3D folded protein ribbon diagram as a premium scientific product photograph. An intricately winding exquisite satin glass ribbon with several clearly defined rolled alpha helices, broad flat arrow sheets, thin curving loops, subtle fine hairline contours on the surface. Graded in luminous arctic cyan, deep electric azure, cornflower blue, soft periwinkle and just a few peach-coral pink tips. Exquisite, softly translucent materials, realistic subtle caustics and highlights, cool rim light, macro depth of field.
Composition: the entire protein is off-centre on the RIGHT two thirds, center at 73% x, in a dynamic diagonal from lower middle to upper right, flowing slightly beyond the top and bottom edges. Fills the height, stays recognizable even cropped vertically into a 4:1 banner. The left 40% is perfectly quiet, near-solid deep midnight indigo navy empty space for a future UI overlay. Misty rich cobalt underwater light behind the subject, very few softly defocused atmospheric glass particles. Polished restrained Apple keynote quality, physically based render, exceptionally crisp in foreground. No visible room or horizon.
Absolutely no typography, no logos, no interface, no charts or labels or frames, no DNA, no neon energy trails, no busy background.
```

### dna.png

```text
Use case: stylized-concept. Asset type: a cinematic scientific header. Ultra wide 3:1 panoramic wallpaper artwork. Single image. No letters or text. Camera: photoreal physically based, sharp macro, shallow depth of field, translucent reflections and a gentle glow, exquisite modern Apple keynote quality. Composition: rich, quiet low-key lighting. Leave the entire left 42% almost solid dark color with zero detail for later typography. All detail with the main focus in the middle right (at 71% horizontally, middle vertically), also works if cropped down to a wider 4.5:1 banner. No title, graphics, elements of UI, charts, logo, digital HUD or borders. Main subject: A single remarkable DNA double helix twisting in a graceful diagonal from just below the bottom middle crossing the top right edge. Elegant fine translucent wavy violet-blue glass backbones joined by regularly spaced thin frosted multi-coloured lilac and coral base pair rods running between them, violet and soft salmon edge reflections, sculptural 3D details, flowing and powerful. Gradient from deep black aubergine on the left into glowing purple/violet layered studio background, very few soft tiny bokeh particles, impeccable glossy polish.
```

### cells.png

```text
Use case: stylized-concept. Asset type: a cinematic scientific header. Ultra wide 3:1 panoramic wallpaper artwork. Single image. No letters or text. Camera: photoreal physically based, sharp macro, shallow depth of field, translucent reflections and a gentle glow, exquisite modern Apple keynote quality. Composition: rich, quiet low-key lighting. Leave the entire left 42% almost solid dark color with zero detail for later typography. All detail with the main focus in the middle right (at 71% horizontally, middle vertically), also works if cropped down to a wider 4.5:1 banner. No title, graphics, elements of UI, charts, logo, digital HUD or borders. Main subject: one beautiful enormous magnified spherical cell floating weightlessly and small companion cells in the far background on the right. Detailed translucent aqua membrane, central inner nucleus gently glowing turquoise-green with organic microscopic texture, fine glimmering granular organelles. Gleaming mint rim highlights. Behind them a very calm out of focus marine teal depth with very few micro particles. A soft gradient from deep dark petrol blue on the left into underwater emerald light on the right. Impeccable polished editorial science illustration.
```

### tasks.png

```text
Use case: stylized-concept. Asset type: square sprite sheet of NINE 3D icon illustrations, in an EXACT 3 by 3 evenly spaced regular invisible grid on pure white #ffffff. The nine individual sculptures are separated by wide clean white margins, no actual borders or panels or rounded square backgrounds. The nine centers sit at 16.67%, 50%, 83.33% along each axis. Each icon occupies 70% of its own square grid cell, and must stay well inside. Keep every sculpture whole. Large, crisp, clear silhouettes. Consistent high-end glossy soft translucent glass, vibrant coloured cores, soft realistic reflections, depth, soft ambient occlusion, pristine bright studio lighting, gently elevated three-quarter view. Elegant contemporary Apple-like premium desktop software iconography. Sparse, no text or letterforms, no logo, numbers or decorations.
Top row from left to right: (1) a small tilted stylized cobalt blue and cyan DNA double helix with rungs; (2) a curving strand of violet glossy spheres of decreasing size streaming in an S curve with a four-point star at the tip; (3) turquoise green scalloped glass circular medallion with a white 3D check mark.
Middle row left to right: (4) three orange and peach slightly offset glass cubes in a row with a fourth floating cube about to snap in place; (5) an angled coral pink and ruby glass flat mosaic grid with bright and dim tiles, 5 rows 5 columns, like a heatmap; (6) a gorgeous tightly folded blue, turquoise and purple protein ribbon with curls, loops and arrow sheet, organic and scientific.
Bottom row left to right: (7) two translucent mint green and cyan round biological cells of different sizes, organic with darker nuclei inside; (8) small indigo, lilac and blue molecular ball and stick sculpture with shiny metal connecting sticks, 6 balls; (9) an ascending three-bar chart made of glossy amber and tangerine glass.
Strictly 9 distinct individual icon objects, perfectly even cells, pure solid white seamless background, little or no cast shadow. No letters or UI.
```

## 官网

目标目录为 [docs](../docs)。保留 `site-desktop.webp` 和 `site-runtime.webp` 的透明通道。`site-night.webp` 复用 `dna.png`，没有单独的提示词。替换素材时核对[官网构建清单](website.md)。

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
