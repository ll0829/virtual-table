# 虚拟滚动表格 Virtual Table

基于 **React 19 + Vite 8 + Canvas 2D** 的高性能虚拟滚动表格，可流畅渲染 **10 万行**数据，通过固定行高 + overscan 实现 O(1) 渲染复杂度，与总数据量无关。

## 在线演示

👉 [https://ll0829.github.io/virtual-table/](https://ll0829.github.io/virtual-table/)

## 功能特性

| 功能 | 说明 |
|------|------|
| 虚拟滚动 | 固定行高 + overscan 预渲染，仅渲染可视区行，O(1) 复杂度 |
| Canvas 渲染 | 跳过 DOM，直接在 Canvas 上绘制，避免重排重绘 |
| 全列筛选 | 顶部搜索框，任意列模糊匹配，实时过滤 |
| 点击排序 | 表头点击循环切换：无排序 → 升序 → 降序 |
| 单元格编辑 | 双击单元格进入编辑，Enter 提交 / Esc 取消 / 失焦提交 |
| 高清适配 | 按 devicePixelRatio 缩放，高分屏清晰显示 |
| 数据统计 | 实时显示总行数、筛选状态、当前排序 |

## 技术栈

| 技术 | 说明 |
|------|------|
| React 19 | UI 框架 |
| Vite 8 | 构建工具 |
| Canvas 2D | 自研渲染引擎，无第三方表格库 |
| JavaScript (JSX) | 开发语言 |

## 快速开始

### 前提条件

- [Node.js 18+](https://nodejs.org/)

### 本地运行

```bash
npm install
npm run dev
```

访问 `http://localhost:5173`。

### 生产构建

```bash
npm run build
npm run preview
```

构建产物输出到 `dist/` 目录。

## 项目结构

```
virtual-table/
├── index.html                     # 入口 HTML
├── vite.config.js                 # Vite 配置（Pages 部署 base 路径）
├── src/
│   ├── main.jsx                   # React 入口
│   ├── App.jsx                    # 主组件：虚拟滚动 + 交互逻辑
│   ├── index.css                  # 全局样式
│   ├── components/
│   │   └── CanvasRenderer.js      # Canvas 渲染引擎（绘制/命中检测）
│   └── utils/
│       └── data.js                # 数据生成、排序、筛选
└── public/
    └── favicon.svg                # 站点图标
```

## 核心实现

### 虚拟滚动原理

固定行高 `ROW_HEIGHT`，通过 `scrollTop` 计算可视区行范围，并向外扩展 `overscan` 行作为缓冲：

```js
const start = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
const end = Math.min(totalRows, Math.ceil((scrollTop + containerHeight) / rowHeight) + overscan);
```

无论数据是 1 万行还是 100 万行，每次渲染的行数恒定（可视区 + overscan），因此性能与数据量无关。

### Canvas 渲染引擎

`CanvasRenderer` 跳过 DOM 节点，直接在 `<canvas>` 上绘制表头、行背景、分隔线和单元格文本：

- 按 `devicePixelRatio` 缩放画布，保证高分屏清晰
- 单元格文本超宽时自动截断并追加省略号
- `hitTest(x, y)` 根据坐标反查命中的表头/单元格，支持排序点击与编辑定位

### 交互流程

| 操作 | 行为 |
|------|------|
| 点击表头 | 循环切换排序（无 → 升 → 降） |
| 双击单元格 | 进入编辑模式，定位输入框 |
| Enter | 提交编辑 |
| Esc | 取消编辑 |
| 输入筛选词 | 实时过滤所有列 |

## 部署

项目已部署至 GitHub Pages，配置要点：

1. `vite.config.js` 中设置生产构建 `base: '/virtual-table/'`（与仓库名一致）
2. 构建产物推送至 `gh-pages` 分支
3. Pages 源选择 `gh-pages` 分支根目录

## 许可证

MIT License
