# Phaser 本地开发环境

Phaser 4.2.1、TypeScript 7.0.2、Vite 8.4.0。Vite 支持 Node.js 20.19+ 的 20.x 版本和 Node.js 22.12+。项目的 npm 下载缓存放在 `.npm-cache/`。

```powershell
npm ci
npm run dev
```

打开 http://127.0.0.1:5173。用方向键或 WASD 移动，收集三个信标。结算后按 Enter 或点「重新开始」。

| 命令 | 用途 |
| --- | --- |
| `npm run typecheck` | 检查项目 TypeScript 类型 |
| `npm run build` | 检查类型并输出 `dist/` |
| `npm run preview` | 在 http://127.0.0.1:4173 预览 `dist/` |

`tsconfig.json` 的 `skipLibCheck` 跳过 Phaser 4.2.1 等依赖的声明文件内部检查，项目源码仍采用严格类型检查。

## 示例源码

| 文件 | 内容 |
| --- | --- |
| [`src/main.ts`](src/main.ts) | 游戏入口、画布缩放、物理系统和场景配置 |
| [`src/scenes/PlayScene.ts`](src/scenes/PlayScene.ts) | 键盘输入、Sprite、静态物体组、碰撞、拾取、Tween |
| [`src/scenes/ResultScene.ts`](src/scenes/ResultScene.ts) | 场景切换与重新开始 |

## Phaser 自带能力

| 系统或组件 | 常见用途 |
| --- | --- |
| `Scene`、`ScenePlugin` | 把菜单、关卡和结算拆为场景，可叠加 HUD 或暂停层 |
| `Image`、`Sprite`、`Text`、`BitmapText`、`Graphics`、`NineSlice` | 图片、角色动画、文字、程序绘制、可拉伸面板 |
| `Container`、`Group`、`Layer` | 子对象使用共同变换、批量管理对象、组织渲染顺序 |
| `Transform`、`Alpha`、`Depth`、`Origin`、`Tint` | 游戏对象按类型具备的位置、透明度、层级、原点和着色能力 |
| `Input`、`Cameras`、`Scale Manager` | 键鼠、触摸、手柄，镜头跟随和画布缩放 |
| `Arcade Physics`、`Matter Physics` | 前者适合矩形或圆形的轻量碰撞，后者适合复杂刚体、约束和关节 |
| `Loader`、`Texture Manager`、`Animation Manager`、`Sound` | 加载资源、管理图集和帧动画、播放音乐音效 |
| `Tween`、`Clock`、`Particles` | 属性插值、场景计时器、粒子特效 |
| `Tilemaps` | 加载 Tiled JSON，建立地图图层和地块碰撞 |
| `Events`、`Data Manager`、`registry` | 事件通信、对象或场景状态、游戏级共享数据 |

[Phaser 4 指南](https://phaser.io/oss/docs/) · [游戏对象组件](https://phaser.io/oss/docs/phaser/concepts/gameobjects/components) · [官方示例](https://phaser.io/oss/examples)

## 常用框架与工具

| 选项 | 适用场景 |
| --- | --- |
| Phaser + Vite + TypeScript | 纯画布玩法和快速原型，本项目采用这套组合。官方还有 Webpack、Rollup、Parcel 等模板。[官方模板](https://phaser.io/oss/docs/phaser/getting-started/project-templates) |
| Phaser + Vue / React / Svelte 等 | Phaser 负责画布内玩法，Web UI 适合表单、设置页、长列表和需要无障碍支持的界面。[官方模板](https://phaser.io/oss/docs/phaser/getting-started/project-templates) |
| rexUI（`phaser4-rex-plugins`） | 画布内布局、按钮组、弹窗、标签页和滚动面板。[rexUI 文档](https://rexrainbow.github.io/phaser3-rex-notes/docs/site/ui-overview/) |
| Phaser PixUI（`phaser-pixui`） | Phaser 4 像素风界面，可用整数缩放保持边缘清晰。[PixUI 文档](https://skhoroshavin.itch.io/phaser-pixui) |
| Phaser Editor v5 | 可视化布置场景、配置资源和预制体，生成 Phaser 代码。[Phaser Editor](https://phaser.io/editor) |
| Tiled | 可视化绘制网格地图，导出 JSON 交给 Phaser Tilemaps。[Tiled 文档](https://docs.mapeditor.org/en/stable/reference/json-map-format/) |
