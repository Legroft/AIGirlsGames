# AI 娘游戏

## 目录

| 路径 | 内容 |
| --- | --- |
| [games/crazy-ai-brawl/](games/crazy-ai-brawl/) | 《疯狂 AI 娘大乱斗》2D 游戏、素材与离线打包脚本 |
| [games/boss-preview/](games/boss-preview/) | 《星星乐园》与充气城堡 Boss 调试场、动画与素材 |
| [examples/phaser-starter/](examples/phaser-starter/) | Phaser、TypeScript 和 Vite 开发示例 |
| `references/` | 《The Fight for Glorton》SWF 参考文件 |
| `dist/crazy-ai-brawl/` | 离线试玩 HTML，由构建脚本生成 |

## 《疯狂 AI 娘大乱斗》

在仓库根目录运行以下 PowerShell 命令，构建后双击 `dist/crazy-ai-brawl/crazy-ai-brawl-retro-2d.html` 即可离线试玩。

```powershell
.\games\crazy-ai-brawl\scripts\build-offline.ps1
```

开发时可直接打开 `games/crazy-ai-brawl/index.html`。

- `src/` 保存对战逻辑、角色绘制、界面与输入。
- `assets/` 保存角色图集、战斗道具、地图背景、第三方样式与[素材署名](games/crazy-ai-brawl/assets/NOTICE.txt)。

## Boss 调试场

```powershell
cd games/boss-preview
npm ci
npm run dev
```

[星星乐园](http://127.0.0.1:4178/)和[充气城堡](http://127.0.0.1:4178/castle/)共用同一个开发服务器。运行 `npm run build` 可生成两个页面的静态文件。

## Phaser 示例

在 `examples/phaser-starter/` 下运行 `npm ci`，再运行 `npm run dev`。详见[示例说明](examples/phaser-starter/README.md)。
