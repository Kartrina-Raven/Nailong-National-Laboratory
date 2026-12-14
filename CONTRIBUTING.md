# 为 Orbit IX 新增作品

需要 Node.js 24 或更新版本。复用其他人的作品或公共星系逻辑前，先与对应维护者沟通。

## 1. 创建自己的目录

从 `main` 派生 `toy/<你的作品名>`。复制模板，并把 `my-toy` 换成你的目录名。

```bash
git switch -c toy/my-toy
cp -R template public/toys/my-toy
npm ci
npm run dev
```

在 `public/toys/my-toy/` 开发。可直接编写 HTML、CSS、JavaScript，也可使用自己的构建工具。最后把可在静态主机上运行的产物放入该目录，保留根目录的 `index.html` 和 `meta.json`。如需提交源代码，可以在同一目录中建立子目录。提交前排除 `node_modules`、凭据、缓存或其他本地文件。

页面资源用 `./assets/example.webp` 这类相对路径。从玩具的入口返回星系用 `href="../../"`。独立页面不会加载公共星系的 CSS 或 JavaScript。

## 2. 编辑元数据

```json
{
  "id": "my-toy",
  "name": "重力实验",
  "author": "你的署名",
  "description": "改变初速度，观察物体如何沿不同轨道运行。",
  "category": "simulation",
  "createdAt": "2026-12-14",
  "planet": {
    "type": "gas",
    "color": "#76B7E5",
    "ring": true,
    "seed": 42
  }
}
```

| 字段 | 规则 |
| --- | --- |
| `id` | 全局唯一，最多 64 字符，小写英文字母、数字和连字符；`demo-` 预留给站点 |
| `name`、`author` | 作品显示名称最多 64 字符，署名最多 48 字符 |
| `description` | 最多 360 字符，说明访问者可以做什么 |
| `category` | 最多 32 字符，格式同 ID。可用 `game`、`simulation`、`experiment`、`test`、`tool`、`other`，也可自定义 |
| `createdAt` | 实际日历日期，格式为 `YYYY-MM-DD` |
| `planet` | 可省略或只指定部分字段。类型为 `rocky`、`gas`、`ice`、`ocean` 或 `lava`，颜色为 `#RRGGBB`，星环为布尔值，种子为 0 至 4294967295 的整数 |

目录名称也必须是由小写字母、数字和连字符组成的 slug。建议目录名与 ID 相同，并固定已经发布的 ID。开发服务器自动更新，新增作品无需编辑公共列表。配置不合法时，开发服务器显示终端警告，校验命令和生产构建会报错。

## 3. 验证和提交

1. 查看首页是否显示新行星，在图鉴中按名称搜索，点选后进入实际页面。
2. 用窄视口测试操作和返回。确认刷新玩具入口能加载资源。
3. 运行 `npm run check:toys` 和 `npm run build`，再用 `npm run preview` 检查产物。
4. 仅提交自己的 `public/toys/<slug>/`，向 `main` 提交 PR，按模板填写改动和实际验证。

公共功能使用 `feat/<主题>`，修复使用 `fix/<问题>`，稳定站点和生产部署来自 `main`。
