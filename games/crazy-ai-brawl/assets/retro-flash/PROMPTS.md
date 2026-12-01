# 复古 Flash 战斗美术试画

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
