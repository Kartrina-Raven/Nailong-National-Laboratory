# Orbit IX

Orbit IX 是一座由高中同学共同维护的非商业交互星系。点选行星，可以打开成员创作的独立小游戏、实验、测试或工具。

当前收录可玩的「反应速度测试」和六颗 Demo 行星。图鉴中的 Demo 只展示不同材质的天体。首页的作者数量按正式作品的署名去重。

## 在本地运行

需要 Node.js 24 或更新版本及 npm。

```bash
npm ci
npm run dev
```

打开 [http://127.0.0.1:5173/](http://127.0.0.1:5173/)。鼠标拖动旋转，右键拖动平移，滚轮缩放。触屏可用单指旋转，双指缩放和平移。按 `/` 或 `Ctrl/Cmd+K` 搜索，按 `Esc` 关闭面板并在退出行星详情时恢复视角。

```bash
npm run check:toys  # 校验作品配置、重复 ID 和入口
npm run typecheck  # 检查 TypeScript 类型
npm run build      # 类型检查并产出 dist/
npm run preview    # 本地预览生产产物
```

## 项目结构

| 路径 | 用途 |
| --- | --- |
| `src/core/site.ts` | 站名、标志、英文副标题、项目介绍和 Demo 开关 |
| `src/core/demos.ts` | 独立的演示行星数据 |
| `src/galaxy/` | Three.js 场景、材质、交互、相机与轨道 |
| `src/components/`、`src/styles/` | 原生 DOM 与 CSS 界面、图鉴及详情 |
| `scripts/toy-index.ts`、`vite.config.ts` | 共享的元数据扫描器、构建索引与开发热更新 |
| `public/toys/<slug>/` | 各成员可独立访问的静态作品 |
| `template/` | 最小作品模板，详细接入流程见 [贡献指南](CONTRIBUTING.md) |

构建时将扫描出的元数据编译进站点。开发服务器同样扫描目录，并在文件增删后更新首页。行星材质由配置或 ID 派生；轨道由 ID 决定优先位置，通过确定性探查调整拥挤位置。大量新增作品或发生分配冲突时，少量既有位置可能调整。

在 `src/core/site.ts` 中将 `showDemos` 改为 `false` 即可隐藏演示。画质、标签和减少动态选项保存在浏览器，进入作品再返回时会尽量恢复当前相机、所选行星和公转状态。WebGL 不可用时自动打开可操作的图鉴。

## GitHub Pages

1. 在 GitHub 仓库的 **Settings → Pages** 将 **Source** 设为 **GitHub Actions**。
2. 将站点代码合并到 `main`。工作流校验配置、构建网站，并把 `dist/` 作为 Pages 产物上传和部署。
3. 在 Actions 的部署记录中查看网站地址。Pull Request 只运行校验与构建。

Vite 构建采用相对 base，玩具入口及资源也使用相对路径。产物可放在根目录或 `/<仓库名>/`，主页地址需带结尾斜杠（或者使用明确的 `index.html`）。如需显式指定 base，可运行 `npm run build -- --base=/仓库名/`。提交作品前请检查独立页面的相对资源和回站链接。

[GitHub Pages 自定义工作流文档](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
