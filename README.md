# Hexo 博客维护指南

这份文档记录了本博客项目的环境搭建、日常写作及部署发布的常用命令。

## 🛠️ 1. 环境准备 (首次使用或换电脑)

如果在一个新的环境中（或重装系统后），需要先安装基础工具：

### 1.1 安装 Node.js & Git
确保系统已安装：
- **Node.js**: [下载地址](https://nodejs.org/)（使用与 CI 一致的 Node.js 22 LTS）
- **Git**: [下载地址](https://git-scm.com/)

### 1.2 启用 pnpm
```bash
corepack enable
corepack prepare pnpm@10.30.3 --activate
```

项目已迁移到 `pnpm`，后续依赖安装和脚本执行请统一使用 `pnpm`。

### 1.3 (可选) 安装 Hexo 全局脚手架
如果你习惯直接输入 `hexo` 命令，可以全局安装 `hexo-cli`：
```bash
pnpm add -g hexo-cli
# 如果提示全局命令不可用，先执行一次：
pnpm setup
```

安装后可直接使用：
```bash
hexo new "文章标题"
```

---

## 📦 2. 项目初始化 (重新接手项目)

当你从 Git 仓库拉取代码，或打开很久没用的本地目录时，**必须**执行此步骤来安装插件和依赖：

```bash
# 进入项目根目录
cd your-blog-folder

# 安装 package.json 中记录的所有依赖
pnpm install --frozen-lockfile
```

> CI 使用 Node.js 22 和项目声明的 pnpm 版本。请统一使用 pnpm 管理依赖和锁文件。

---

## ✍️ 3. 日常写作命令

### 新建文章

```bash
pnpm exec hexo new "文章标题"
# 简写: pnpm exec hexo n "文章标题"

```

如果已全局安装 `hexo-cli`，也可以直接使用 `hexo new "文章标题"`。

执行后会在 `source/_posts/` 目录下生成对应的 `.md` 文件。

### 本地预览 (调试)

写完文章后，在本地查看效果：

```bash
# 1. 清除缓存 (建议每次都做，防止样式不更新)
pnpm exec hexo clean

# 2. 生成静态页面
pnpm exec hexo generate  # 简写: pnpm exec hexo g

# 3. 启动本地服务器
pnpm exec hexo server    # 简写: pnpm exec hexo s

```

启动后访问：`http://localhost:4000`

---

## 🚀 4. 部署发布

确认本地预览无误后，暂存要发布的文件，再提交并推送：

```bash
git status
git diff
git add -- <要发布的文件>
git commit -m "描述本次修改"
git push origin main
```

推送 `main` 会触发 `.github/workflows/pages.yml`，按锁文件安装依赖、构建、检查站内链接，再发布至 GitHub Pages。发布结果在仓库的 **Actions → Pages** 中查看。仓库的 **Settings → Pages → Source** 使用 **GitHub Actions**。本地构建后可运行 `pnpm run check:links`。

---

## ❓ 常见问题排查

* **`hexo: command not found`**:
请改用 `pnpm exec hexo` 执行命令，或先运行 `pnpm add -g hexo-cli` 并执行 `pnpm setup` 后重开终端。
* **页面空白或样式错乱**:
通常是缓存问题，请务必执行 `pnpm exec hexo clean` 后再重新生成。

---

## 🔧 6. 依赖与项目维护命令

项目统一使用 `pnpm@10.30.3`，版本已同时记录在 `package.json` 和 GitHub Actions 配置中，依赖解析结果记录在 `pnpm-lock.yaml`。日常维护请使用以下命令：

```bash
# 检查运行环境
node --version
pnpm --version

# 按锁文件安装，适合 CI、换电脑或排查环境问题
pnpm install --frozen-lockfile

# 添加运行时依赖（会同步更新 package.json 和 pnpm-lock.yaml）
pnpm add <package-name>

# 删除依赖
pnpm remove <package-name>

# 查看过期依赖，并按需升级
pnpm outdated
pnpm update

# 仅更新指定依赖
pnpm update <package-name>

# 检查依赖安全问题
pnpm audit

# 查看项目直接依赖
pnpm list --depth 0
```

### 6.1 推荐的日常工作流

```bash
# 新建文章
pnpm run new -- "文章标题"

# 清理、生成并启动本地预览
pnpm run clean
pnpm run build
pnpm run server

# 需要执行其他 Hexo 子命令时
pnpm exec hexo <command>
```

### 6.2 文章图片与更新时间

- 将文章图片放在 `source/img/` 下，正文使用以 `/img/` 开头的路径，并将图片随文章一并提交。
- 实质修订文章后，可在 front matter 中添加 `updated: YYYY-MM-DD HH:mm:ss`。主题会在修订时间与发布日期不同时显示更新日期。
- 博客的 Atom 订阅地址为 [atom.xml](https://darkwilldie.github.io/atom.xml)，包含最近 20 篇文章。

### 6.3 迁移后的约定

- 依赖安装使用 `pnpm install`，可复现安装使用 `pnpm install --frozen-lockfile`。
- 项目脚本使用 `pnpm run <script>`，未注册的 Hexo 命令使用 `pnpm exec hexo <command>`。
- 不要提交 `package-lock.json`、`npm-shrinkwrap.json` 或 `yarn.lock`；项目唯一的依赖锁文件是 `pnpm-lock.yaml`。
- 仓库中的部分旧博客文章保留了当时的 npm 示例，那些内容是历史记录，不属于当前项目维护流程。

### 6.4 文章检查

新文章请填写标题、日期和一个分类。分类使用 `biology`、`development`、`diary`、`education`、`machine-learning`、`math` 或 `tools`。标签可为空。优先复用已有标签，新标签会提示检查，确认长期使用后可更新 `tools/check-posts.cjs` 中的列表。

```bash
pnpm run check:posts
```

检查会验证文章元数据、分类、正文是否为空以及文章链接是否冲突。正文少于 200 个字符和新标签只产生警告，图片等媒体正文也可通过空正文检查。草稿存放于 `source/_drafts/`，不参与文章检查。CI 在构建前运行此检查，构建后检查站内链接。