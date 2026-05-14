# Netlify 部署指南（行迹 travel-planner）

适合 **已有 GitHub 仓库**、想用 Netlify 公网访问的场景（与 Vercel 二选一即可）。

---

## 一、在 Netlify 创建站点

1. 打开 [https://www.netlify.com](https://www.netlify.com) ，用 **GitHub** 注册/登录。  
2. 控制台选 **Add new site** → **Import an existing project**。  
3. 选 **GitHub**，按提示授权 Netlify 读取仓库。  
4. 在列表里选中 **`Raina-0423/travel-planner`**（或你的仓库名）→ **Import**。

---

## 二、构建设置（一般可自动识别）

首次导入时 Netlify 会读仓库里的 **`netlify.toml`**：

- **Build command**：`npm run build`  
- **Node**：`20`（在 `netlify.toml` 的 `NODE_VERSION` 里已写）

**不要**在网页里再手写一个冲突的「Publish directory」去覆盖插件（保持默认即可，由 `@netlify/plugin-nextjs` 处理）。

---

## 三、环境变量（必做）

在站点：**Site configuration → Environment variables**（或部署前 **Configure** 步骤里），添加与本地 **`.env.example`** / **`.env.local`** 一致的变量（值从本机复制，**勿泄露**）：

| Key | 说明 |
|-----|------|
| `AMAP_WEB_KEY` | 高德 Web 服务 |
| `NEXT_PUBLIC_AMAP_JS_KEY` | 高德 JS（浏览器） |
| `NEXT_PUBLIC_AMAP_JS_SECURITY` | JS 安全密钥 |
| `DEEPSEEK_API_KEY` | DeepSeek |
| `DEEPSEEK_API_BASE` | 可选，默认 `https://api.deepseek.com` |
| `AMAP_WEB_SECRET` | 可选 |
| `UNSPLASH_ACCESS_KEY` | 可选 |

保存后对 **Production**（及需要的 **Deploy Previews**）生效；改完后在 **Deploys** 里 **Trigger deploy → Clear cache and deploy site** 一次更稳。

---

## 四、高德控制台放行域名

与 Vercel 相同：在 [高德开放平台](https://lbs.amap.com/) 里，把 Netlify 给你的域名加入 **JS 安全密钥 / 白名单**，例如：

- `https://你的站点名.netlify.app`

若绑定自定义域名，再追加一条。

---

## 五、PWA / 图标

`public/manifest.json` 里路径为相对路径 **`/`**，换域名后照常可用，一般无需改。

---

## 六、AI 生成较慢时的说明（重要）

- Netlify **免费档** 上对 **单次函数执行时间** 有上限（常见约 **10 秒** 级，具体以 Netlify 当前文档为准）。  
- 本项目 **AI 生成行程** 有时需 **10～20 秒以上**：在免费档上可能出现 **超时 / 504**。  
- 若遇到：可 **重试**、或考虑 **Netlify 付费档** / **更长超时方案**，或仅在本地跑重请求。  
- **路径规划、POI** 等较快接口通常不受影响。

---

## 七、构建失败：Exposed secrets / `DEEPSEEK_API_BASE`

若日志提示仓库中存在 **exposed secrets** 并指向 **`DEEPSEEK_API_BASE`**：多为 **`.env.example`** 里曾有过 `DEEPSEEK_API_BASE=https://...` 被误扫。请 **拉取最新代码** 后重推；或在 Netlify 报错页 **Review exposed secrets** 按提示处理。

**Netlify 环境变量**里：**可删除 `DEEPSEEK_API_BASE` 这一项**（不配置），应用会使用 `lib/deepseek.ts` 中的默认官方 API 地址。

---

## 八、更新线上版本

```bash
git add .
git commit -m "描述"
git push origin main
```

Netlify 会对默认生产分支自动拉取并重新构建（视你连接的 branch 而定，一般为 `main`）。

---

## 九、本地用 Netlify CLI 预览（可选）

```bash
npm install -g netlify-cli
netlify login
netlify dev
```

需本机已有 `.env.local`；详细见 [Netlify CLI 文档](https://docs.netlify.com/api-and-cli-guides/cli-guides/get-started/).
