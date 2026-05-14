# 行迹 · 国内旅游规划

面向移动端的 **国内行程规划 Web 应用**：用 **DeepSeek** 生成行程、**高德地图** 做 POI 与路线，数据 **仅保存在本机浏览器**（无需登录）。

---

## 功能概览

- **AI 生成行程**：城市、游玩天数、偏好标签（自然/文化/美食/亲子/宠物等）→ 结构化多日行程与景点说明  
- **POI 校准**：服务端多策略检索 + 旅遊场景评分；低置信匹配时避免错误套用外部名称/图片  
- **行程编辑**：按天浏览、拖拽排序、增删改景点、拍照建议、网红打卡/氛围标签  
- **多景点串联**：任意添加 POI → AI 辅助排序 → 多种交通方式路线对比（省时间 / 省路费 / 地铁优先）  
- **地图展示**：高德 JS 2.0；路线按 **驾车 / 步行 / 公交 / 地铁** 等分段 **不同颜色与线型** 绘制  
- **跳转高德导航**：串联页整条路线或分段、详情景点卡片可唤起 **高德地图**（起点终点回写）  
- **城市搜索**：AutoComplete；支持简称与规范化；点击外部关闭下拉；无结果提示  
- **PWA**：`manifest.json` + SVG 图标，可「添加到主屏幕」  

---

## 技术栈

| 类别 | 技术 |
|------|------|
| 框架 | Next.js 14（App Router）、React 18、TypeScript |
| 样式 | Tailwind CSS、shadcn 风格组件 |
| 状态 | Zustand + persist（localforage / IndexedDB） |
| 地图 | 高德 Web 服务 API + 高德 JS API 2.0 |
| 模型 | DeepSeek Chat（JSON Mode） |
| 交互 | `@dnd-kit`、framer-motion |

---

## 快速开始

### 环境要求

- **Node.js** ≥ 18（推荐使用项目内置工具链或 nvm / fnm 等自行安装）

### 安装与开发

```bash
git clone <your-repo-url> travel-planner
cd travel-planner
npm install
```

复制环境变量模板并填写密钥：

```bash
cp .env.example .env.local
# 编辑 .env.local，填入高德与 DeepSeek 等配置（勿提交）
```

启动开发服务：

```bash
npm run dev
```

浏览器访问 [http://localhost:3000](http://localhost:3000)。

### 常用脚本

| 命令 | 说明 |
|------|------|
| `npm run dev` | 开发模式 |
| `npm run build` | 生产构建 |
| `npm run start` | 启动生产服务（需先 build） |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript 检查 |

---

## 环境变量

见仓库根目录 **`.env.example`**。部署到 **HTTPS**（如 Vercel）时，请在高德控制台为线上域名配置 **安全密钥 / 白名单**，否则地图或 JS API 可能受限。

| 变量 | 说明 |
|------|------|
| `AMAP_WEB_KEY` | 高德 Web 服务 Key（服务端 POI、路径规划） |
| `AMAP_WEB_SECRET` | 可选，开启 Web 服务签名校验时使用 |
| `NEXT_PUBLIC_AMAP_JS_KEY` | 高德 JS API Key（浏览器） |
| `NEXT_PUBLIC_AMAP_JS_SECURITY` | JS API 安全密钥 |
| `DEEPSEEK_API_KEY` | DeepSeek API Key |
| `DEEPSEEK_API_BASE` | 可选，默认 `https://api.deepseek.com` |
| `UNSPLASH_ACCESS_KEY` | 可选 |

**切勿**将 `.env.local` 提交到 Git。

---

## 目录结构（摘要）

```text
app/                 # 页面与 API Routes（generate / connect / amap 代理等）
components/          # 布局、地图、行程卡片、路线对比、UI
lib/                 # 类型、store、高德与 DeepSeek 封装、URI 工具等
public/
  icon.svg           # 应用图标（与品牌 Logo 方案一致）
  brand/             # Logo 备选 SVG
```

更细的交接说明与本地路径约定见 **`HANDOFF.md`**（若仓库中包含）。

---

## 部署提示

- **Vercel**：分步说明见 [docs/DEPLOY-VERCEL.md](./docs/DEPLOY-VERCEL.md)。  
- **Netlify**：分步说明见 [docs/DEPLOY-NETLIFY.md](./docs/DEPLOY-NETLIFY.md)（仓库已含 `netlify.toml` + `@netlify/plugin-nextjs`）。

概要：代码在 GitHub → 在平台 Import → 配置环境变量 → 高德放行线上域名 → 部署。Netlify 免费档对超长 AI 请求可能超时，文档中有说明。

---

## 品牌与文档

- 应用名：**行迹**  
- Slogan：**国内旅游 · 智能规划**（见首页文案）  
- Logo：三站点串联弧线图形，源文件见 `public/icon.svg`  

---

## 许可证

本项目为 **private** 或未公开许可证时，默认保留所有权利；开源前请自行补充 `LICENSE`。
