# Vercel 部署指南（行迹 travel-planner）

本文档区分两部分：

- **开发者已在本仓库完成的准备工作**（你无需重复做）
- **只能由你本人完成的步骤**（GitHub 账号、密钥、网页点击）

---

## 一、仓库里已就绪的内容

| 项目 | 说明 |
|------|------|
| `next build` | 已在本地跑通，Vercel 默认执行 `npm run build` 即可 |
| `.gitignore` | 已忽略 `.env.local`，密钥不会被提交 |
| `vercel.json` | 声明 Next.js 与 AI 接口时长（路由内另有 `maxDuration`） |
| `README.md` | 功能与环境变量说明 |

> 部署前请把本次修改 **提交并推送到 GitHub**（若你拉取本机最新代码）。

---

## 二、你需要完成的步骤（按顺序）

### 步骤 1：在 GitHub 上创建空仓库

1. 登录 [https://github.com](https://github.com)  
2. 右上角 **+** → **New repository**  
3. **Repository name**：例如 `travel-planner`（可自定）  
4. **不要**勾选 *Add a README*（避免推送冲突）  
5. 点 **Create repository**，记下页面上的仓库地址，例如：  
   `https://github.com/你的用户名/travel-planner.git`

---

### 步骤 2：在本机把代码推到 GitHub

在终端进入项目目录后执行（**把 URL 换成你自己的**）：

```bash
cd ~/Desktop/travel-planner

git remote -v
```

- 若 **没有任何输出**，执行：

```bash
git remote add origin https://github.com/你的用户名/travel-planner.git
git push -u origin main
```

- 若 **已有 origin** 但地址不对：

```bash
git remote set-url origin https://github.com/你的用户名/travel-planner.git
git push -u origin main
```

首次 `git push` 时浏览器会提示登录 GitHub（或输入 **Personal Access Token**，不能用账号密码）。

推送成功后，在 GitHub 网页刷新仓库，应能看到完整代码（**不应**出现 `.env.local`）。

---

### 步骤 3：注册 Vercel 并导入项目

1. 打开 [https://vercel.com](https://vercel.com) → **Sign Up**  
2. 选择 **Continue with GitHub**，按提示授权  
3. **Add New…** → **Project**  
4. 在列表里选中 **travel-planner**（你的仓库名）→ **Import**  
5. **Framework Preset**：保持 **Next.js**  
6. **Root Directory**：默认 `./`（整个仓库根目录就是 Next 项目）  
7. **不要先点 Deploy** → 先做 **步骤 4** 配置环境变量（也可部署失败后在 Dashboard → Settings → Environment Variables 补）

---

### 步骤 4：在 Vercel 填写环境变量

在导入页找到 **Environment Variables**，逐个 **Add**（名称必须完全一致）。  
值从你本机 **`.env.local`** 里复制（不要发给任何人、不要贴到聊天）。

| Name | 是否必填 |
|------|----------|
| `AMAP_WEB_KEY` | 必填 |
| `NEXT_PUBLIC_AMAP_JS_KEY` | 必填 |
| `NEXT_PUBLIC_AMAP_JS_SECURITY` | 必填 |
| `DEEPSEEK_API_KEY` | 必填 |
| `DEEPSEEK_API_BASE` | 可选，不填则用 `https://api.deepseek.com` |
| `AMAP_WEB_SECRET` | 若你高德控制台开启了 Web 服务签名则填 |
| `UNSPLASH_ACCESS_KEY` | 可选 |

**Environment**：至少勾选 **Production**；建议 **Preview** 一并勾选。

填完后点 **Deploy**，等待 **Building** 变绿。

---

### 步骤 5：高德开放平台放行线上域名（必做）

否则线上容易出现 **地图白屏**、AutoComplete 失败，而本地正常。

1. 登录 [高德开放平台](https://lbs.amap.com/)  
2. 进入你所使用的 **Key** / **安全密钥（jscode）** 对应的应用设置  
3. 在 **域名白名单 / Referer / 安全密钥使用域名** 等处，按高德当前界面说明添加：  
   - `https://你的项目名.vercel.app`  
   - 若之后绑定自定义域名，再添加 `https://你的域名.com`  

保存后等待几分钟生效。

---

### 步骤 6：验收

1. 打开 Vercel 给出的 **Production URL**（形如 `https://xxx.vercel.app`）  
2. 测：首页选城市、生成行程、打开地图、串联页路线  
3. 若 **AI 或路线 500**：到 Vercel → **Deployments** → 点开失败那次 → **Logs** 查看是否缺环境变量  
4. 若 **地图不加载**：检查步骤 5 域名与 `NEXT_PUBLIC_AMAP_*`

---

### 步骤 7：以后更新线上版本

本地修改后：

```bash
git add .
git commit -m "描述修改"
git push
```

Vercel 会自动对 **main**（或你设置的生产分支）重新部署。

---

## 三、我无法代你完成的操作（说明）

以下涉及你的账号与隐私，必须由你在浏览器或本机终端完成：

- 创建 GitHub 仓库、`git push` 登录鉴权  
- 在 Vercel 勾选授权仓库、点击 Deploy  
- 从 **你自己的** `.env.local` 复制 Key 到 Vercel（我无法读取你的密钥）  
- 在高德控制台添加你的 **Vercel 域名**

若某一步报错，把 **完整报错原文**（注意打码密钥）发出来即可继续排查。
