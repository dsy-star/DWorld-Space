# DWorld Space

<p align="center">
  <strong>数字栖居 · 你的私人数字空间</strong>
</p>

<p align="center">
  一个基于 Next.js 16 + React 19 + Tailwind CSS v4 构建的现代化个人云盘与仪表盘系统。<br>
  集文件管理、在线预览、桌面仪表盘、书签管理、倒计时、便签于一体。
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16.2.9-000?logo=next.js" alt="Next.js">
  <img src="https://img.shields.io/badge/React-19.2.4-61DAFB?logo=react" alt="React">
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss" alt="Tailwind CSS">
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript" alt="TypeScript">
  <img src="https://img.shields.io/badge/license-MIT-green" alt="License">
</p>

---

## ✨ 功能特性

### 🖥️ 桌面仪表盘
- **时钟天气** — 实时时钟 + 天气预报
- **格言卡片** — 每日一句随机名言/格言
- **快捷云盘** — 一键直达文件管理
- **书签管理** — 自定义快捷链接，拖拽排序
- **倒计时** — 追踪重要日期
- **便签** — 轻量记事，本地持久化
- **鼠标跟随光晕** — 沉浸式动态背景
- **暗色/亮色主题** — 一键切换，跟随系统

### ☁️ 云盘管理
- **用户认证** — JWT 登录/登出，角色管理（admin / user）
- **文件浏览** — 面包屑导航，列表/网格视图切换
- **文件搜索** — 按文件名实时搜索，按类型筛选
- **文件操作** — 上传（按钮+拖拽）、下载、新建文件夹
- **回收站** — 删除可恢复，彻底删除
- **收藏功能** — 标记常用文件，快速访问
- **最近文件** — 最近操作记录追踪
- **分页浏览** — 适配大目录场景
- **用户管理** — admin 可添加/删除普通用户

### 📂 文件预览
- **图片预览** — PNG / JPG / GIF / WebP / SVG / BMP / ICO
- **文本预览** — TXT / JSON / XML / 代码文件语法高亮
- **Markdown 预览** — 渲染格式化文档
- **HTML 预览** — iframe 沙箱渲染
- **DOCX 预览** — 使用 mammoth.js 解析
- **PPTX 预览** — 使用 JSZip 解析为图片画廊
- **临时分享 Token** — 为外部服务生成 5 分钟有效预览链接

---

## 🏗️ 技术栈

| 技术 | 用途 |
|---|---|
| [Next.js 16](https://nextjs.org/) (App Router) | React 全栈框架 |
| [React 19](https://react.dev/) | UI 库 |
| [TypeScript](https://www.typescriptlang.org/) | 类型安全 |
| [Tailwind CSS v4](https://tailwindcss.com/) | 原子化样式 |
| [framer-motion](https://www.framer.com/motion/) | 交互动效 |
| [@phosphor-icons/react](https://phosphoricons.com/) | 图标库 |
| [marked](https://marked.js.org/) | Markdown 渲染 |
| [mammoth.js](https://github.com/mwilliamson/mammoth.js) | DOCX 解析 |
| [JSZip](https://stuk.github.io/jszip/) | PPTX/ZIP 解析 |

---

## 🚀 快速开始

### 前置要求

- **Node.js** >= 18.x（推荐 20.x LTS）
- **npm** / **pnpm** / **yarn**

### 本地开发

```bash
# 1. 克隆或进入项目
cd dworld-space

# 2. 安装依赖
npm install

# 3. 配置环境变量（可选，不配置则使用默认值）
cp .env.example .env.local

# 4. 启动开发服务器
npm run dev

# 5. 浏览器打开 http://localhost:3000
# 默认管理员账号：admin / 123456
```

### 生产构建

```bash
# Windows 平台 (Turbopack 不支持 win32/x64，需加 --webpack)
npm run build -- --webpack

# Linux / macOS 平台
npm run build

# 启动生产服务器
npm start
# 默认监听 http://localhost:3000
```

> **注意**：Next.js 16 在 Windows x64 上默认使用 Turbopack，但 Turbopack 原生模块在 Win32 平台不可用。  
> 如遇到 `Turbopack is not supported on this platform` 错误，请使用 `next build --webpack`。

---

## 📦 部署指南

### 方式一：直接部署到 Linux 服务器（推荐）

```bash
# 1. 安装 Node.js 20.x
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs unzip

# 2. 安装 PM2 进程管理
sudo npm install -g pm2

# 3. 传输项目到服务器
# 在本地打包
tar czf dworld-space.tar.gz --exclude=node_modules --exclude=.next --exclude=.git .
# 上传到服务器
scp dworld-space.tar.gz user@your-server:/home/user/

# 4. 在服务器上安装并构建
ssh user@your-server
cd /home/user
tar xzf dworld-space.tar.gz
cd dworld-space
npm install
npm run build

# 5. 配置环境变量
# 编辑 .env.local 文件，务必设置 JWT_SECRET：
# JWT_SECRET=your-strong-random-secret
# DCLOUD_ROOT=/path/to/your/files

# 6. 使用 PM2 启动
pm2 start npm --name "dworld" -- start
pm2 save
pm2 startup
```

### 方式二：Docker 部署

```dockerfile
# Dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/next.config.ts ./

EXPOSE 3000
ENV PORT=3000
CMD ["npm", "start"]
```

```bash
# 构建并运行
docker build -t dworld-space .
docker run -d \
  --name dworld \
  -p 3000:3000 \
  -v /path/to/files:/home/dual/files \
  -e JWT_SECRET=your-secret \
  dworld-space
```

### 方式三：宝塔面板 / 1Panel

```bash
# 1. 通过面板文件管理器上传项目
# 2. 在终端中执行
cd /www/wwwroot/dworld-space
npm install
npm run build

# 3. 在面板中创建 Node.js 站点：
#    - 启动文件：node_modules/next/dist/bin/next
#    - 启动参数：start
#    - 端口：3000
#    - 注意务必设置环境变量 JWT_SECRET

# 4. 配置反向代理（Nginx）：
#    - 代理地址：http://127.0.0.1:3000
#    - 开启 WebSocket 支持
```

### 方式四：Cloudflare Tunnel 公网映射

参考 [Cloudflare Tunnel 官方文档](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/)：

```bash
# 安装 cloudflared
curl -L https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 -o cloudflared
chmod +x cloudflared
sudo mv cloudflared /usr/local/bin/

# 登录并创建隧道
cloudflared tunnel login
cloudflared tunnel create dworld-tunnel

# 配置 /etc/cloudflared/config.yml
# tunnel: <your-uuid>
# credentials-file: /root/.cloudflared/<your-uuid>.json
# ingress:
#   - hostname: your-domain.com
#     service: http://localhost:3000
#   - service: http_status:404

# 设置 DNS 并启动
cloudflared tunnel route dns dworld-tunnel your-domain.com
sudo cloudflared service install
sudo systemctl start cloudflared
```

---

## ⚙️ 环境变量

| 变量 | 默认值 | 说明 |
|---|---|---|
| `PORT` | `3000` | 服务监听端口 |
| `JWT_SECRET` | `dcloud-dev-secret` | JWT 签名密钥（生产环境务必修改） |
| `DCLOUD_ROOT` | `/home/dual/files` | 文件存储根目录 |

---

## 🗂️ 项目结构

```
dworld-space/
├── src/
│   ├── app/
│   │   ├── page.tsx          # 主页 - 仪表盘
│   │   ├── layout.tsx        # 根布局
│   │   ├── globals.css       # 全局样式
│   │   ├── login/page.tsx    # 登录页面
│   │   ├── cloud/page.tsx    # 云盘页面
│   │   └── api/              # API 路由
│   │       ├── files/        # 文件列表（分页、排序）
│   │       ├── folders/      # 新建文件夹
│   │       ├── upload/       # 文件上传
│   │       ├── download/     # 文件下载
│   │       ├── preview/      # 文件预览
│   │       ├── trash/        # 回收站
│   │       ├── login/        # 用户登录
│   │       ├── password/     # 修改密码
│   │       ├── users/        # 用户管理（admin）
│   │       ├── notes/        # 便签 API
│   │       ├── static/       # 静态资源代理
│   │       ├── temp-token/   # 临时分享 Token
│   │       └── verify/       # Token 验证
│   ├── components/
│   │   ├── dashboard/        # 仪表盘子组件
│   │   ├── Sidebar.tsx       # 云盘侧边栏
│   │   ├── Toolbar.tsx       # 工具栏
│   │   ├── FileGrid.tsx      # 文件列表/网格
│   │   ├── UploadZone.tsx    # 上传区域
│   │   ├── PreviewModal.tsx  # 预览弹窗
│   │   ├── ConfirmDialog.tsx # 确认弹窗
│   │   ├── NewFolderDialog.tsx # 新建文件夹
│   │   ├── Pagination.tsx    # 分页
│   │   ├── PasswordDialog.tsx # 修改密码
│   │   ├── UserManagePanel.tsx # 用户管理面板
│   │   └── ThemeToggle.tsx   # 主题切换
│   └── lib/
│       ├── auth.ts           # JWT 认证
│       ├── config.ts         # 文件路径 + 工具函数
│       ├── types.ts          # 类型定义
│       ├── user-store.ts     # 用户存储
│       ├── starred.ts        # 收藏功能
│       ├── quotes.ts         # 格言库
│       └── useIsMobile.ts    # 移动端检测
├── public/                   # 静态资源
├── scripts/
│   └── add-user.js           # CLI 用户管理脚本
├── .env.example
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

---

## 🔧 常用命令

```bash
# 开发
npm run dev           # 启动开发服务器

# 构建
npm run build         # 生产构建
npm run build -- --webpack  # Windows 上构建

# 运行
npm start             # 启动生产服务器

# 代码检查
npm run lint          # ESLint 检查

# PM2 管理
pm2 status            # 查看进程状态
pm2 logs dworld       # 查看日志
pm2 restart dworld    # 重启
pm2 stop dworld       # 停止

# 用户管理（命令行）
node scripts/add-user.js  # 交互式创建用户
```

---

## 🐳 配套组件

- **文件存储根目录**由 `DCLOUD_ROOT` 环境变量指定，默认为 `/home/dual/files`
- 每个用户拥有独立子目录，路径隔离防止越权
- admin 用户可通过 Web 界面管理普通用户

---

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

---

## 📄 许可证

[MIT](LICENSE)

---

<p align="center">
  Made with ❤️ · DWorld Space
</p>
