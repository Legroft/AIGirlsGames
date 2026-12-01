# AI 娘游戏

## 目录

| 路径 | 内容 |
| --- | --- |
| [games/crazy-ai-brawl/](games/crazy-ai-brawl/) | 《疯狂 AI 娘大乱斗》2D 游戏、素材与离线打包脚本 |
| [examples/phaser-starter/](examples/phaser-starter/) | Phaser、TypeScript 和 Vite 开发示例 |
| `references/` | 本地 SWF 参考资料 |
| `dist/crazy-ai-brawl/` | 离线试玩 HTML，由构建脚本生成 |

## 《疯狂 AI 娘大乱斗》

在仓库根目录运行以下 PowerShell 命令。构建后双击 `dist/crazy-ai-brawl/crazy-ai-brawl-retro-2d.html`，进入练习场并选择 DeepSeek 和主控甲板即可查看复古美术。

```powershell
.\games\crazy-ai-brawl\scripts\build-offline.ps1 -RetroArt
```

省略 `-RetroArt` 可构建标准版 `crazy-ai-brawl.html`。开发时可直接打开 `games/crazy-ai-brawl/index.html` 查看标准版。

- `src/` 保存对战逻辑、角色绘制、界面与输入。
- `assets/` 保存立绘、复古试画、第三方样式与[素材署名](games/crazy-ai-brawl/assets/NOTICE.txt)。

## Phaser 示例

在 `examples/phaser-starter/` 下运行 `npm ci`，再运行 `npm run dev`。详见[示例说明](examples/phaser-starter/README.md)。
