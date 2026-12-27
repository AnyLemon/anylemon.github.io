# AnyLemon 的项目文档与开发笔记

[打开网站](https://anylemon.github.io/) · [项目文档](https://anylemon.github.io/projects/) · [使用教程](https://anylemon.github.io/tutorials/) · [博客](https://anylemon.github.io/blog/) · [RSS](https://anylemon.github.io/feed.xml)

这里维护可公开阅读的项目说明和文章。站点由 Markdown 生成，在 GitHub Pages 发布。文章、目录、中文搜索、插画和字体由本站提供。家物志的示例使用模拟数据，本站不运行家庭服务。

## 在 GitHub 上写一篇文章

1. 打开 [博客目录](https://github.com/AnyLemon/anylemon.github.io/tree/main/content/blog)，选择 **Add file → Create new file**。文件名用短英文，例如 `my-first-note.md`。
2. 复制下方模板，把日期、标题、摘要、标签和正文换成实际内容。正文从二级标题 `##` 开始。若标题含冒号等符号，可用双引号包住。
3. 选择 **Commit changes**，提交到 `main`。在 [Actions](https://github.com/AnyLemon/anylemon.github.io/actions/workflows/pages.yml) 查看构建和部署进度。站点会更新目录、文章列表、搜索索引、站点地图和订阅源。

```markdown
---
title: 文章标题
description: 读完这篇文章能学到什么
date: 2026-12-27
tag: 开发记录
icon: pen-line
---

## 起因

从一个实际问题开始写。
```

想关联某个已收录的项目，可在头部加 `project: jiawuzhi`。项目博客会带回手册的链接。`draft: true` 只会让构建忽略该文，**公开仓库里提交的草稿仍然可见**。

## 新项目如何收录

每次发布时，GitHub Actions 通过 [GitHub 公开仓库接口](https://docs.github.com/en/rest/repos/repos#list-repositories-for-a-user) 获取 AnyLemon 的公开项目，将目录一并写入 [项目页](https://anylemon.github.io/projects/)。读者打开页面时还会实时查询更新。接口暂时不可用时保留本次发布的目录和“GitHub 仓库”入口。发布流程使用内置的只读凭据，网页只发匿名请求，无需另配密钥。

已有手册的同名项目、文档站本身、私有仓库、停用仓库、Fork 以及 `site.mjs` 中列为 `exclude` 的仓库会跳过。新项目卡片展示仓库名、简介和语言，点击进入 GitHub。新建、重命名或转为私有后，可以在 [发布工作流](https://github.com/AnyLemon/anylemon.github.io/actions/workflows/pages.yml) 点 **Run workflow** 立即更新静态列表。若仅需本地检查目录，可在构建前执行 `node scripts/catalog.mjs`。

要写自己的完整手册，在 [项目目录](https://github.com/AnyLemon/anylemon.github.io/tree/main/content/projects) 中新建 `my-app/index.md`。目录名用小写英文、数字、短横线或下划线。`repo` 填本人名下的公开仓库名，尚未公开的项目可以省略。下方例子中的仓库名请换成实际名称。

```markdown
---
title: 我的应用
label: 项目概览
description: 项目能解决什么问题，适合谁使用
date: 2026-12-27
group: 开始使用
icon: house
repo: my-app
version: v1.0.0
---

## 从这里开始

介绍项目并写出第一步。
```

同一个文件夹下的其他 Markdown 文件自动成为章节。例如 `my-app/start.md` 可以这样写。

```markdown
---
title: 第一次使用我的应用
description: 完成安装和首次设置
date: 2026-12-27
label: 快速上手
kind: tutorial
group: 开始使用
tag: 新手入门
order: 1
icon: rocket
keywords: [安装, 启动]
---

## 开始前

列出需要的环境，以及怎样判断是否成功。
```

- `kind` 可选 `guide`（普通手册，默认）、`tutorial`（同时收入使用教程）、`release`（版本更新）。博客直接放在 `content/blog/`。
- `group` 用于侧栏分组。`order` 越小排列越靠前。`label` 是侧栏的短标题。`tag` 用于列表筛选。
- 项目首页默认选取前四个章节为快捷入口。也可以在首页头部加入 `shortcuts: [start, features]`，列表项需是同目录已有的文件名，不含 `.md`。
- `icon` 使用 [Lucide](https://lucide.dev/icons/) 图标名。项目插图放在 `public/img/`，在项目首页设置 `art: /img/my-app.webp`。未设置时会使用图标。
- 站内文章链接使用发布路径，例如 `[家物志](/projects/jiawuzhi/)`。正文图片写作 `![图片说明](/img/example.webp)`。搜索快捷键为 `Ctrl+K`、`⌘K` 或 `/`。

## 本地预览与检查

推荐 Node.js 24。在仓库根目录执行以下命令。Windows PowerShell 也可以使用 `npm.cmd`。

```sh
npm ci --ignore-scripts
npm run dev
```

打开 [本地预览](http://127.0.0.1:4321/)。修改 `content/`、`public/` 或 `assets/` 后等待构建完成并刷新页面。修改 `scripts/`、`site.mjs` 请重启预览进程。按 `Ctrl+C` 停止。

也可以通过命令创建模板。命令会检查路径并拒绝覆盖已有文件。模板默认标记为草稿，写完请去掉 `draft: true`。

```sh
npm run new -- project my-app "我的应用"
npm run new -- tutorial my-app/start "快速上手"
npm run new -- guide my-app/features "功能说明"
npm run new -- release my-app/v1-1 "版本更新"
npm run new -- blog my-note "开发随笔"
```

运行 `npm run check` 构建并检查站内链接、锚点、搜索、RSS 和图解。`npm run preview` 仅预览上次构建的 `dist/`。浏览器测试可执行 `npm run test:ui`，需要本机 Chrome、Edge 或 Playwright Chromium。可以用 `CHROME_PATH` 指定浏览器路径。无本机浏览器时可先执行 `npx playwright install chromium`。

## 发布范围

[发布工作流](.github/workflows/pages.yml) 在推送到 `main` 时构建并测试，只有成功后才将 `dist/` 交给 Pages。可从 Actions 手动重跑。托管使用 [公开仓库的 GitHub Pages](https://docs.github.com/zh/pages/getting-started-with-github-pages/what-is-github-pages) 和 [标准 GitHub 托管执行器](https://docs.github.com/en/billing/concepts/product-billing/github-actions)。仓库的 Pages 发布源为 GitHub Actions。

请只提交可公开的文件，尤其注意截图和下载材料。不要提交账号凭据、家庭数据库、真实票据和备份。`public/` 下的文件会原样发布。离线图解在 `public/downloads/`，在线练习的示例图片由同一份图解生成。

站点插画由内置 ImageGen 生成。字体 Nunito Sans、Caveat 和 Lucide 图标的授权文件随静态资源一并提供。
