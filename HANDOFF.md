# 项目交接文档（开新窗口后第一时间读这个）

> 行迹 · 国内旅游规划 — Next.js 14 + 高德地图 + DeepSeek 移动端竖屏 Web 应用。
>
> 用户角色：产品向偏 AI 方向的新手，需要手把手指引。所有命令、报错都倾向「直接给可粘贴的方案」。
> 系统：macOS arm64 (Apple Silicon)，没有 brew/系统 npm，项目用本地内置 Node。

---

## 1. 关键路径

| 内容 | 路径 |
| --- | --- |
| 项目根目录 | `~/Desktop/travel-planner` |
| 本地 Node 工具链（npm 内置在这里） | `~/Desktop/travel-planner/.toolchain/node-v20.18.0-darwin-arm64/bin` |
| 环境变量文件（含真实 Key，**不要提交**） | `~/Desktop/travel-planner/.env.local` |
| 原始 PRD / Plan 文件 | `/Users/mac/.cursor/plans/china-travel-planner-app_e6fa079a.plan.md` |
| 用户主要工作终端文件（observe-only） | `/Users/mac/.cursor/projects/1778752223987/terminals/5.txt` |

## 2. 一键启动 dev server（用户已用过）

> ⚠️ Agent shell 沙箱无法访问国内 API（高德/DeepSeek），**必须让用户在自己终端运行**。

```bash
export PATH="$HOME/Desktop/travel-planner/.toolchain/node-v20.18.0-darwin-arm64/bin:$PATH" && cd ~/Desktop/travel-planner && ulimit -n 524288 && npm run dev
```

终端里看到 `✓ Ready in xxxms` 即成功。中间一堆 `Watchpack Error (watcher): Error: EMFILE: too many open files, watch` 是 macOS 文件监听上限警告，**直接忽略不影响功能**。

清理重启（如果端口占用或 `.next` 缓存坏掉）：
```bash
lsof -ti:3000,3001,3002 2>/dev/null | xargs kill -9 2>/dev/null; pkill -9 -f "next dev" 2>/dev/null; rm -rf ~/Desktop/travel-planner/.next; echo "✅ 清理完成"
```

## 3. 技术栈

- **Framework**: Next.js 14.2.x (App Router) + TypeScript + React 18
- **样式**: Tailwind + 自写 shadcn 风格组件
- **状态**: Zustand + persist 中间件
- **持久化**: localforage（IndexedDB）— 浏览器端本地存储，无登录
- **拖拽**: `@dnd-kit/core` + `@dnd-kit/sortable`
- **动画**: framer-motion
- **地图**: 高德 JS API 2.0（`AMap.Driving/Transfer/Walking/AutoComplete/PlaceSearch/Geocoder/Geolocation/CircleMarker`） + 高德 Web 服务（POI v5、路径 v5 + v3 fallback）
- **AI**: DeepSeek `deepseek-chat` JSON Mode

## 4. 项目结构

```text
travel-planner/
├── app/
│   ├── layout.tsx                  竖屏壳 + BottomNav
│   ├── page.tsx                    首页：城市/时长/偏好 → AI 生成
│   ├── itineraries/page.tsx        我的行程列表
│   ├── plan/[id]/page.tsx          行程详情（地图 + Day Tabs + CRUD）
│   ├── connect/page.tsx            多景点串联 + RouteCompare
│   ├── settings/page.tsx           设置 + 插件清单
│   └── api/
│       ├── ai/generate/route.ts    AI 生成行程（含 POI 校准 + 宠物友好）
│       ├── ai/connect/route.ts     AI 推荐景点顺序
│       ├── amap/poi/route.ts       高德 POI 搜索代理
│       └── amap/route/route.ts     高德路径规划代理（4 模式并发）
├── components/
│   ├── layout/      Page, PageHeader, BottomNav
│   ├── map/         AmapView（带"我的位置"切换 + 缩略图气泡）, PoiSearch, CityAutoComplete
│   ├── itinerary/   SpotCard, DaySection, AddSpotDialog, SpotEditDialog, PhotoCarousel, PetBadge
│   ├── transport/   RouteCompare（6 种交通方式独立样式）
│   └── ui/          button, card, dialog, tabs, input, textarea
└── lib/
    ├── types.ts          所有类型（Itinerary/Spot/PhotoTip/Pet 等）
    ├── store.ts          Zustand store（CRUD + 拖拽）
    ├── storage.ts        localforage ↔ Zustand persist 适配
    ├── amap.ts           高德服务端封装（POI/geocode/driving/walking/transitV5+V3）
    ├── amap-loader.ts    高德 JS API 客户端按需加载
    ├── deepseek.ts       DeepSeek 调用 + Prompt 模板
    ├── city-theme.ts     16 个城市主题色配置
    └── utils.ts          cn / format*
```

## 5. 已完成功能

### 功能 1：AI 行程生成 + CRUD

- 首页输入城市（高德 AutoComplete 自动补全） + 选时长（半天/1-5天） + 勾偏好标签（8 个含 🐾 宠物友好）
- POST `/api/ai/generate` → DeepSeek JSON Mode 输出行程 → 服务端用 **4 级 POI 回退** 校准每个景点坐标
  - 城内精确 → 城内宽松 → 全国 + 城名前缀 → 地理编码兜底
- 详情页 Day Tabs + 时间轴 SpotCard，CRUD：增（POI 搜索弹窗）/ 删（左滑 + 编辑弹窗里的删除按钮）/ 改（编辑弹窗）/ 重排（dnd-kit 长按拖动）

### 功能 2：多景点串联 + 三种路线偏好

- `/connect` 连续添加景点（高德 POI 搜索） → AI 推荐最优顺序 → 并行调高德 4 种路径规划（驾车/步行/公交快/公交少换乘）
- `RouteCompare` 三 Tab：省时间 / 省路费 / 地铁优先；总耗时·总距离·总费用 + 每段独立卡片
- 6 种交通方式独立样式：驾车🚗蓝 / 打车🚕橙 / 步行👣绿 / 公交🚌紫 / 地铁🚆靛 / 骑行🚴青
- 步骤里自动 reclassify（"地铁1号线" → 地铁色，"步行 X 米" → 步行色）
- 无地铁/公交时 ⚠️ 提示 + 自动 fallback 步行/驾车

### 功能 3：移动端竖屏 UI

- viewport 锁竖屏，安全区适配，PC 居中 480px 手机壳渐变背景
- 底部 4 Tab：首页 / 我的行程 / 串联 / 设置
- PWA manifest + SVG icon

### 已增强（最近一轮修复）

1. **地图 Bug**：景点坐标全部解析成功；marker 用 SVG 自定义编号 pin（每个景点不同色）+ 黑色名称气泡 + 22×22 缩略图；左上角【景点/我的位置】切换 Tab；右上角"重新定位"按钮
2. **宠物友好**：偏好标签 🐾；AI 输出 `petFriendly` 4 态 + `petNote`；卡片显示 `PetBadge` 可点击查看政策详情
3. **主图轮播**：`PhotoCarousel` 组件，4s 自动轮播 + 触摸滑动 + 桌面 hover 箭头 + 底部进度条
4. **拍照建议增强**：AI 输出结构化 `photoTipsRich = [{spot, outfit, timing, bgm, text}]`；UI 每条 tip 配缩略图 + 🌹穿搭/☀️时段/🎵BGM 三色徽章
5. **城市主题色**：16 个国内热门城市预设（北京🏯红、上海🌃蓝、杭州🍃绿、成都🐼橙、重庆🌶️红、广州🌺黄、深圳🌆蓝、西安🏯棕、苏州🏞️青、南京🌸紫、厦门🏖️青、青岛🍺蓝、哈尔滨❄️灰、三亚🌴金、拉萨🏔️橙、丽江🌸紫）

## 6. 环境变量（`.env.local`）

> 用户的 Key 已写入，**不要在新对话里再问用户要 Key**，直接读 `.env.local`：

```text
AMAP_WEB_KEY=               # 服务端：POI + 路径规划
AMAP_WEB_SECRET=            # 可选签名密钥
NEXT_PUBLIC_AMAP_JS_KEY=    # 浏览器：地图渲染 + AutoComplete
NEXT_PUBLIC_AMAP_JS_SECURITY= # JS 安全密钥
DEEPSEEK_API_KEY=           # sk- 开头
# DEEPSEEK_API_BASE 一般留空；需自定义时再填（默认见 lib/deepseek.ts）
UNSPLASH_ACCESS_KEY=        # 留空，未启用
```

## 7. 测试快捷命令（agent 侧调用用户 dev server）

> 用户 server 在 localhost:3000，agent shell 可以打 localhost 但**不能直连**高德/DeepSeek 域名，所以测试必须通过 user server 代理：

```bash
# POI 搜索
curl -s "http://localhost:3000/api/amap/poi?keywords=%E8%A5%BF%E6%B9%96&city=%E6%9D%AD%E5%B7%9E"

# 路径规划（驾车/公交/步行/地铁优先 并发）
curl -s -X POST http://localhost:3000/api/amap/route -H 'Content-Type: application/json' \
  -d '{"origin":"120.149,30.246","destination":"120.213,30.290","city":"杭州"}'

# AI 生成行程（10-20s）
curl -s -X POST http://localhost:3000/api/ai/generate -H 'Content-Type: application/json' \
  -d '{"city":"北京","durationType":"1d","preferences":["pet","culture"]}'

# AI 串联景点
curl -s -X POST http://localhost:3000/api/ai/connect -H 'Content-Type: application/json' \
  -d '{"city":"杭州","spots":[...]}'

# 类型检查
cd ~/Desktop/travel-planner && export PATH="$HOME/Desktop/travel-planner/.toolchain/node-v20.18.0-darwin-arm64/bin:$PATH" && npm run typecheck
```

## 8. Agent shell 沙箱已知限制

- ❌ 无法 `kill` / `pkill` 用户进程（操作不被允许）
- ❌ 无法 `ps`（sysmond service not found）
- ❌ 无法直连 `restapi.amap.com` / `api.deepseek.com`（代理 403）
- ✅ 可以读写 `~/Desktop/travel-planner/` 任意文件
- ✅ 可以访问 `registry.npmjs.org`、`nodejs.org`、`github.com`
- ✅ 可以 curl 用户的 `localhost:3000`（agent 与 user 共享 lo 接口）
- ✅ 可以启动新的后台进程（但杀不了）

→ 涉及"重启 dev server / 杀进程"的操作必须给用户**可直接粘贴的命令**让他在自己终端做。

## 9. 已知小问题 / TODO（用户未提但可优化）

- AMap photos 部分 URL 是 http://，部署到 https Vercel 后会被混合内容拦截，需要在 generate API 里把 `http://` 改成 `https://`（已加但仅对 `store.is.autonavi.com` 一类，需要再检查）
- next.config.mjs 的 images remotePatterns 需要时再加
- "我的位置"用浏览器定位精度有限，可考虑加 IP 定位 fallback
- 串联模式的地图轨迹线目前用主题色单线绘制，没有按段切换颜色（RouteCompare 卡片里有区分），后续可在 connect 页的 AmapView 里渲染多段不同样式 polyline
- DeepSeek 偶尔输出 JSON 解析失败，需要加重试逻辑

## 10. 开新窗口的开场白模板（用户复制给新 agent）

> "请先读 `~/Desktop/travel-planner/HANDOFF.md` 了解项目完整状态。我的开发 server 在 localhost:3000 运行中。然后帮我 [具体需求]。"

或更详细：

> "继续国内旅游规划项目 travel-planner。
> - 项目根目录：~/Desktop/travel-planner
> - 详细背景看 HANDOFF.md
> - 我的需求：xxxxx"
