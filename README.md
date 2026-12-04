# 海河蓝调 · Haihe Blues

程序化生成的海河夜景三维街景短片（Three.js + GSAP），单文件自包含 HTML，可直接在浏览器播放。

## 在线预览

- **15 秒版（推荐）**：https://jsjack.github.io/haihe-blues/
- 完整版 HTML：仓库内 `海河蓝调.html`

## 目录结构

| 路径 | 说明 |
| --- | --- |
| `15秒版/海河蓝调_15秒.html` | 15 秒版成品，资产已内联，5.0 MB 单文件 |
| `15秒版/场景/` | 15 秒版源码：场景模块、镜头调度、材质与灯光配置 |
| `场景/` | 完整版源码 |
| `海河蓝调.html` | 完整版成品（单文件，5.0 MB） |
| `docs/index.html` | GitHub Pages 部署入口（与 15 秒版成品同一份文件） |

## 场景源码要点

- `geometry.js` / `towers.js` / `waterfront.js` / `arcades.js` — 建筑体量、堤岸、拱廊生成
- `materials.js` / `lighting.js` — 材质与沿河照明
- `cinematography.js` — 分镜与运镜调度（`pack.py` 将源码与资产打包为单文件 HTML）
- `city-life.js` / `sports-car.js` — 城市动态元素

## 说明

- 渲染成片（`*.mp4`）体积达数十 MB，未纳入版本库；如需分发请另行使用 Release 附件。
- 若干资源署名见 `15秒版/场景/assets/Three-LICENSE.txt`。

## 本地运行

成片 HTML 无需构建，直接用浏览器打开即可；修改源码后执行 `python3 15秒版/场景/pack.py` 重新打包。
