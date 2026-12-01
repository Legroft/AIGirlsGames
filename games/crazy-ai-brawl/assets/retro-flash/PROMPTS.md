# 复古 Flash 战斗美术生成记录

使用内置 ImageGen 修改第一轮生成素材。角色图集与平台使用透明背景，场景背景不透明。

DeepSeek 人设参考 ZipZipPipe 的《AI娘化》。鲸鱼娘原型为上善无形。DeepSeek 试画沿用 CC BY-NC-SA 4.0。

- [ZipZipPipe《AI娘化》](https://www.pixiv.net/artworks/148186519)
- [上善无形的鲸鱼娘原型](https://b23.tv/Kn7yvnF)
- [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans)

## DeepSeek 角色图集

`deepseek-atlas.png`

```text
Use case: style-transfer. Asset: functional 2D side-view Flash sprite atlas. The given image is the edit target for layout, poses and character identity. Redraw it MUCH simpler like a charming low-budget amateur browser Flash fighting game made in 2005, not modern indie game art. Keep exactly 3 columns by 2 rows in the same row-major pose order and keep each sprite entirely inside its one cell at same scale. Character still the blue-haired DeepSeek whale maid, facing right. Reduce each sprite to a huge rounded head, two compact dark eyes with blue pupils, tiny nose or none, mitten fists, stout tiny legs and wide black shoes. Use one bold solid near-black contour, mostly broad flat fills, at most ONE hard-edged shadow per material. Navy blouse and skirt become simple flat blue shapes, apron becomes a white semicircle with just one simple navy dot-whale emblem, hair becomes 4 or 5 navy lobes with ONE light blue streak, white ruffle becomes 5 simple bumps. Keep the big chunky bifurcated whale tail. Remove all filigree, buttons, trim embroidery, tiny highlights, intricate fabric folds and decorative lace. Let the legacy vector-style line feel blunt and slightly imperfect. No painterly shading, gleam trails, gradients, bloom, texture, depth rendering, lighting, text, signs, checkerboard or backdrop. Every pixel outside the character outline must be alpha zero without vignette or cast shadow. True transparent PNG.
```

## 太空算力站背景

`deck-background.png`

```text
Use case: style-transfer. Asset: clean 3:2 battle background for a 2005 amateur Flash platform-fighting game. Use the input only for the idea of a station observation room and a ringed planet. Strip detail back radically, intentionally naïve and broad. Paint the view as a mostly flat ink-purple night rectangle. One big flat muted blue-purple circle at upper right, two solid curved planet bands, and one flat thick oval ring. A handful of tiny white dots as stars. Frame this with three thick dark steel gray squared struts along the screen edges, absolutely simple silhouettes with one black stroke. Along the very bottom and on the far sides, blocky black and plum server rectangles with occasional single pale blue rectangles as indicator lights, like three colors per object. Wide unobstructed play space stays dark; foreground platforms will be drawn separately. Straight orthographic framing with no three-dimensional vanishing point. Avoid glow, bevels, lit panels, scenery detail, text, baroque cuts, small shapes beyond sparse stars, high saturation, and photorealism. Flat pure RGB fills, no gradients. Imagine deliberately primitive browser-game art made with early Flash rectangle, oval, and pen tools.
```

## 站台图集

`deck-platforms.png`

```text
Use case: style-transfer. Asset: early-2000s 2D Flash game foreground sprites. Simplify the two platform objects in the reference radically. Keep the SAME layout, one very wide primary deck in upper part and one short floating platform beneath, separated by a lot of transparent space. Both are broad geometric blocks and have perfectly flat continuous top surfaces so feet land visibly on the surface. Visually homemade 2005 Flash cartoon in 4 or 5 flat colors. Shallow plain gray top bands, tapering simple charcoal wedged undersides, single strong black marker-style stroke. Allow one cyan rectangular indicator in the middle and one small yellow stripe at each end. Delete segmented panel bevels, cutouts, vents, bolts, piping, highlights, reflections, texture and glow. Rectangular from side, one solid horizontal top edge. No lettering, scenery, floor, glow, shadow, checkerboard or anything outside either sprite. Actual transparent alpha outside both sprites, no background vignette. Keep generous margin and gutter so each panel can be cropped.
```

## 角色、地图与道具扩充

这批素材由内置 ImageGen 生成。角色参考对应的人设原画与现有 DeepSeek 图集，地图参考主控甲板背景，道具参考主控甲板平台。其余三张地图复用平台图集，按场景配色区分。

### GPT 动作图集

`gpt-atlas.png`

```text
Use case: subject-sheet. Create a NEW production 2D fighting game sprite sheet of GPT, white-haired lavender dragon girl. The first supplied image is the original character identity and costume reference. The second is the existing DeepSeek in-game style and body proportions reference only. Rival fighters for the SAME game. Aim at a charming simple 2005 browser Flash cartoon: huge round head with big eyes, short compact body, oversize mitten hands, small flat boots, thick continuous charcoal outline, opaque flat paint fills, maximum one hard-edged shadow shape and one hair highlight. Trace the RECOGNIZABLE silhouette and main color blocking of the supplied identity. White hair, two curved horns, lavender eyes, white dress shortened into a chunky coat silhouette, small lavender bat wings and a thick lilac dragon tail as unmistakable secondary shapes. Only a few hair lobes. Keep the pale lavender palette and show separation from Kimi.
MANDATORY regular 4 COLUMNS by 2 ROWS, landscape 3:2 canvas. Eight isolated full-body sprites, all strictly facing RIGHT in three-quarter side view and all at the same scale. Center every pose within its own evenly sized grid cell. Leave clear transparent padding around each cell including costume, prop, and hair. No touching cells. Every foot in frame. No labels, borders, or background. Row 1 left to right: (1) idle, both feet planted; (2) running, forward leg extended and rear leg kicked back; (3) running alternate, compress and swap legs; (4) midair jump with both legs bent. Row 2 left to right: (5) horizontal straight punch with a clearly extended empty mitten fist; (6) upright uppercut with the right fist high and other fist at waist; (7) signature grounded action: leans forward and thrusts a spare hand forward like a dragon breathing fire; (8) signature aerial action: jumps diagonally right, curls her tail and throws one hand downward and right. Draw just the fighter with her physical prop in poses 7 or 8 when specified, no detached projectiles, VFX, motion strokes, impacts, particles, or terrain. Simple inexpensive Flash animation artwork, strictly 2D. Transparent alpha background.
```

### Claude 动作图集

`claude-atlas.png`

```text
Use case: subject-sheet. Create a NEW production 2D fighting game sprite sheet of Claude, copper-haired scholar girl. The first supplied image is the original character identity and costume reference. The second is the existing DeepSeek in-game style and body proportions reference only. Rival fighters for the SAME game. Aim at a charming simple 2005 browser Flash cartoon: huge round head with big eyes, short compact body, oversize mitten hands, small flat boots, thick continuous charcoal outline, opaque flat paint fills, maximum one hard-edged shadow shape and one hair highlight. Trace the RECOGNIZABLE silhouette and main color blocking of the supplied identity. Bright copper hair, cream high collar and sleeves, black ribbon and warm black-and-rust skirt. Shorten hem to toy proportions. Keep her dark brown notebook parked at her hip across the first six poses, simple orange and black silhouette.
MANDATORY regular 4 COLUMNS by 2 ROWS, landscape 3:2 canvas. Eight isolated full-body sprites, all strictly facing RIGHT in three-quarter side view and all at the same scale. Center every pose within its own evenly sized grid cell. Leave clear transparent padding around each cell including costume, prop, and hair. No touching cells. Every foot in frame. No labels, borders, or background. Row 1 left to right: (1) idle, both feet planted; (2) running, forward leg extended and rear leg kicked back; (3) running alternate, compress and swap legs; (4) midair jump with both legs bent. Row 2 left to right: (5) horizontal straight punch with a clearly extended empty mitten fist; (6) upright uppercut with the right fist high and other fist at waist; (7) signature grounded action: with her arm out horizontally, tosses a simple slim brown fountain pen held at release, keep the notebook at her hip; (8) signature aerial action: jumps with one arm thrust upward holding a GIANT brown fountain pen over her head like a rising blade. The pen must remain inside cell.. Draw just the fighter with her physical prop in poses 7 or 8 when specified, no detached projectiles, VFX, motion strokes, impacts, particles, or terrain. Simple inexpensive Flash animation artwork, strictly 2D. Transparent alpha background.
```

### Gemini 动作图集

`gemini-atlas.png`

```text
Use case: subject-sheet. Create a NEW production 2D fighting game sprite sheet of Gemini, indigo-and-violet star cat girl. The first supplied image is the original character identity and costume reference. The second is the existing DeepSeek in-game style and body proportions reference only. Rival fighters for the SAME game. Aim at a charming simple 2005 browser Flash cartoon: huge round head with big eyes, short compact body, oversize mitten hands, small flat boots, thick continuous charcoal outline, opaque flat paint fills, maximum one hard-edged shadow shape and one hair highlight. Trace the RECOGNIZABLE silhouette and main color blocking of the supplied identity. Vivid violet hair, two purple cat ears, thick dark violet cat tail, short violet jacket and shorts, bright tiny four-point star on collar. Turquoise and pink accents only. Keep boots plain purple and white.
MANDATORY regular 4 COLUMNS by 2 ROWS, landscape 3:2 canvas. Eight isolated full-body sprites, all strictly facing RIGHT in three-quarter side view and all at the same scale. Center every pose within its own evenly sized grid cell. Leave clear transparent padding around each cell including costume, prop, and hair. No touching cells. Every foot in frame. No labels, borders, or background. Row 1 left to right: (1) idle, both feet planted; (2) running, forward leg extended and rear leg kicked back; (3) running alternate, compress and swap legs; (4) midair jump with both legs bent. Row 2 left to right: (5) horizontal straight punch with a clearly extended empty mitten fist; (6) upright uppercut with the right fist high and other fist at waist; (7) signature grounded action: braces both palms forward like releasing an electric ball, hands visible and separated; (8) signature aerial action: springs upward, feet leave the ground, arm and index finger raised and other arm thrown out wide, long cat tail swings down. Draw just the fighter with her physical prop in poses 7 or 8 when specified, no detached projectiles, VFX, motion strokes, impacts, particles, or terrain. Simple inexpensive Flash animation artwork, strictly 2D. Transparent alpha background.
```

### Kimi 动作图集

`kimi-atlas.png`

```text
Use case: subject-sheet. Create a NEW production 2D fighting game sprite sheet of Kimi, silver-haired moon maid. The first supplied image is the original character identity and costume reference. The second is the existing DeepSeek in-game style and body proportions reference only. Rival fighters for the SAME game. Aim at a charming simple 2005 browser Flash cartoon: huge round head with big eyes, short compact body, oversize mitten hands, small flat boots, thick continuous charcoal outline, opaque flat paint fills, maximum one hard-edged shadow shape and one hair highlight. Trace the RECOGNIZABLE silhouette and main color blocking of the supplied identity. Silver-white hair with a simple scalloped headband, navy bow on the left side of head, navy cloak with a single flat pale crescent accent and white skirt. Keep a long white side curl and crescent-shaped hair edge. No horns, wings, or tail.
MANDATORY regular 4 COLUMNS by 2 ROWS, landscape 3:2 canvas. Eight isolated full-body sprites, all strictly facing RIGHT in three-quarter side view and all at the same scale. Center every pose within its own evenly sized grid cell. Leave clear transparent padding around each cell including costume, prop, and hair. No touching cells. Every foot in frame. No labels, borders, or background. Row 1 left to right: (1) idle, both feet planted; (2) running, forward leg extended and rear leg kicked back; (3) running alternate, compress and swap legs; (4) midair jump with both legs bent. Row 2 left to right: (5) horizontal straight punch with a clearly extended empty mitten fist; (6) upright uppercut with the right fist high and other fist at waist; (7) signature grounded action: plants both feet and extends her right palm horizontal like firing a straight moonbeam, other arm back; (8) signature aerial action: leaps vertically with legs tucked, hands crossed diagonally over forehead and the simple navy cape swinging out. Draw just the fighter with her physical prop in poses 7 or 8 when specified, no detached projectiles, VFX, motion strokes, impacts, particles, or terrain. Simple inexpensive Flash animation artwork, strictly 2D. Transparent alpha background.
```

### 通义千问动作图集

`qwen-atlas.png`

```text
Use case: subject-sheet. Create a NEW production 2D fighting game sprite sheet of Qwen, blue-haired folding-fan girl. The first supplied image is the original character identity and costume reference. The second is the existing DeepSeek in-game style and body proportions reference only. Rival fighters for the SAME game. Aim at a charming simple 2005 browser Flash cartoon: huge round head with big eyes, short compact body, oversize mitten hands, small flat boots, thick continuous charcoal outline, opaque flat paint fills, maximum one hard-edged shadow shape and one hair highlight. Trace the RECOGNIZABLE silhouette and main color blocking of the supplied identity. Blue periwinkle hair, tilted navy mini hat, matte midnight blue and white dress with short side folds, dark shoes and one pale-blue trim. Use distinct hat and fan and keep a blue/white palette without whale tail, maid headband or cat ears.
MANDATORY regular 4 COLUMNS by 2 ROWS, landscape 3:2 canvas. Eight isolated full-body sprites, all strictly facing RIGHT in three-quarter side view and all at the same scale. Center every pose within its own evenly sized grid cell. Leave clear transparent padding around each cell including costume, prop, and hair. No touching cells. Every foot in frame. No labels, borders, or background. Row 1 left to right: (1) idle, both feet planted; (2) running, forward leg extended and rear leg kicked back; (3) running alternate, compress and swap legs; (4) midair jump with both legs bent. Row 2 left to right: (5) horizontal straight punch with a clearly extended empty mitten fist; (6) upright uppercut with the right fist high and other fist at waist; (7) signature grounded action: sweeps a wide open navy folding fan horizontally in her front hand, 3 simple bamboo fan ribs; (8) signature aerial action: springs up and swings her open navy folding fan up diagonally right over her head. Large prop held in hand, fully contained within tile.. Draw just the fighter with her physical prop in poses 7 or 8 when specified, no detached projectiles, VFX, motion strokes, impacts, particles, or terrain. Simple inexpensive Flash animation artwork, strictly 2D. Transparent alpha background.
```

### 散热外环背景

`radiator-background.png`

```text
Use case: stylized-concept. Make a NEW full-bleed 3:2 landscape side-scrolling arena BACKGROUND for a 2005 browser Flash fighting game. First image is the exact visual simplicity, stroke weight, color blocking, and resolution/aspect reference for a different room in the same game, not a composition to copy. This background is for an exterior radiator ring above a distant planet. Use dark ink-blue space, a cropped muted rust planet on the far LEFT and a very wide cool gray metal rim visible at the far top. One tall segmented flat solar panel silhouette at the bottom RIGHT and a few 4-point stars. Vast open sky across the middle, charcoal and dusty rust accents. Slightly muted background palette so high contrast actors and gameplay geometry placed later are clearly visible against it. Very large flat areas, only 4-6 matte fills, thick charcoal outlines, mild warm color accents in small areas, everything hand-drawn from simple angular shapes. Flat side view, no complex perspective, no depth of field, no light bloom, no texture, no gradients, no greebles, no detailed painted geometry. Keep central 65 percent of image especially uncluttered with one large flat dark-to-mid-value color. Full-width side and lower ambience is behind the gameplay. No floating ledges, no stage floor in the center, no characters, no game HUD, no labels, no logo.
```

### 中继井背景

`relay-background.png`

```text
Use case: stylized-concept. Make a NEW full-bleed 3:2 landscape side-scrolling arena BACKGROUND for a 2005 browser Flash fighting game. First image is the exact visual simplicity, stroke weight, color blocking, and resolution/aspect reference for a different room in the same game, not a composition to copy. This background is for a deep vertical communications relay shaft. Use a flat dark plum center, with two oversized muted purple relay conduits and a handful of pale rectangular lamps extending vertically along far left and right sides only. At lower center one gigantic muted square socket with a diamond bolt symbol and straight thick cable lines linking it to the rails. A visually obvious vertically oriented industrial room. Slightly muted background palette so high contrast actors and gameplay geometry placed later are clearly visible against it. Very large flat areas, only 4-6 matte fills, thick charcoal outlines, mild warm color accents in small areas, everything hand-drawn from simple angular shapes. Flat side view, no complex perspective, no depth of field, no light bloom, no texture, no gradients, no greebles, no detailed painted geometry. Keep central 65 percent of image especially uncluttered with one large flat dark-to-mid-value color. Full-width side and lower ambience is behind the gameplay. No floating ledges, no stage floor in the center, no characters, no game HUD, no labels, no logo.
```

### 接驳舱背景

`shuttle-background.png`

```text
Use case: stylized-concept. Make a NEW full-bleed 3:2 landscape side-scrolling arena BACKGROUND for a 2005 browser Flash fighting game. First image is the exact visual simplicity, stroke weight, color blocking, and resolution/aspect reference for a different room in the same game, not a composition to copy. This background is for an enclosed spacecraft docking bay and airlock. Use muted dark slate-teal with amber metal trim. Shape a big shut octagonal dark bulkhead door behind everything in the CENTER. A single amber stripe runs along the far lower edge. At far left and right only, paired boxy airlock mechanisms with two small flat orange indicators each. Closed rectangular industrial shapes, roomy plain center. Slightly muted background palette so high contrast actors and gameplay geometry placed later are clearly visible against it. Very large flat areas, only 4-6 matte fills, thick charcoal outlines, mild warm color accents in small areas, everything hand-drawn from simple angular shapes. Flat side view, no complex perspective, no depth of field, no light bloom, no texture, no gradients, no greebles, no detailed painted geometry. Keep central 65 percent of image especially uncluttered with one large flat dark-to-mid-value color. Full-width side and lower ambience is behind the gameplay. No floating ledges, no stage floor in the center, no characters, no game HUD, no labels, no logo.
```

### 投射物与战斗道具图集

`combat-props.png`

```text
Use case: subject-sheet. Make a NEW square sprite atlas of exactly 9 isolated little 2D fighting game objects, a very simple retro 2005 browser Flash cartoon with thick charcoal outlines and opaque flat fills, like the platform art reference. Exactly 3 equal columns by 3 equal rows. Object fully visible precisely centered inside its own cell, all objects standalone, generous transparent gutters, all alpha. No labels, no numbering, no marks outside objects, no background. All side-view, no gradients, one simple highlight per object. Row 1 left to right: (1) blue square data disk like a tiny blue floppy disk with white label and cyan corner; (2) lilac right-pointing pulse bolt with two bumpy trailing peaks; (3) rounded purple and peach comet capsule with flat orange trail pointing left, nose right. Row 2 left to right: (4) a copper and dark brown fountain pen pointing RIGHT horizontally; (5) a round purple electric ball with big yellow four point star in center, all on one shape; (6) a sharp mint green fan-shaped wind crescent pointing right. Row 3 left to right: (7) round orange and black cartoon bomb with short white zigzag fuse attached; (8) low wide dark slate pressure mine with cyan circular button in middle, almost twice as wide as tall; (9) yellow power crystal diamond with white cross-shaped sheen in center. Favor strong shapes that read at 24 pixels. No perspective or realism.
```
