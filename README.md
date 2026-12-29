# Lemon Shelf · 柠檬书架

一个用 Markdown 维护的多项目文档站和个人博客，发布在 GitHub Pages。读者可以按项目查功能、教程和版本记录，也能按主题读文章、搜索到具体章节，或订阅某一个分类。

[项目手册](content/projects/) · [独立文章](content/blog/) · [博客分类](content/categories.yml) · [站点设置](site.mjs) · [发布流程](.github/workflows/pages.yml)

## 内容放在哪里

| 想做的事 | 编辑位置 | 站内入口 |
| --- | --- | --- |
| 介绍一个项目 | `content/projects/<项目 ID>/index.md` | `/projects/` |
| 添加手册章节、教程或更新 | `content/projects/<项目 ID>/<章节 ID>.md` | 项目目录、教程页和归档 |
| 写一篇独立博客 | `content/blog/<文章 ID>.md` | `/blog/` |
| 写一篇与项目一起维护的博客 | `content/projects/<项目 ID>/blog/<文章 ID>.md` | 博客分类和相关文章中的项目入口 |
| 开一个博客分类 | `content/categories.yml` | `/blog/category/<分类 ID>/` |

项目、分类和文章 ID 使用小写英文字母、数字、连字符或下划线。所有博客共用 `/blog/<文章 ID>/` 地址，文件名在全站博客中须唯一。保留文件名就可以换分类，原文章链接仍然有效。

## 本地预览

使用 Node.js 22 或更高版本。进入仓库目录后运行以下命令。

```sh
npm ci
npm run dev
```

在浏览器打开终端显示的本地地址。修改 `content/`、`assets/` 或 `public/` 后会重新构建，刷新浏览器即可查看。修改 [站点设置](site.mjs) 或构建脚本后请重启预览。

## 收录一个开源项目

「更多公开项目」会读取站点所有者的 GitHub 公开仓库列表。它显示仓库链接、简介、语言和归档状态，跳过私有、派生、已禁用、本站及已有文档的仓库。可在 `site.mjs` 的 `exclude` 中隐藏指定仓库。读取失败时优先使用构建时的列表。

需要完整手册时，给项目建一个独立目录。下面的命令会生成草稿，也可以直接在 GitHub 的 **Add file → Create new file** 中按同样的路径写 Markdown。

```sh
npm run new -- project my-app "示例应用" "把表格转换为网页可用的数据"
npm run new -- guide my-app/formats "支持的格式"
npm run new -- tutorial my-app/start "第一次转换"
npm run new -- release my-app/v1-0 "1.0 版本记录"
```

- 在 `index.md` 里写用途和入口。可选的 `repo` 填同一账号下的实际仓库名，`version` 填展示版本，`shortcuts: [start, formats]` 指向本项目内已发布的章节。
- 章节用 `kind` 区分手册 `guide`、教程 `tutorial` 和版本记录 `release`。`group` 控制目录分组，`order` 越小越靠前。教程可以用 `tag` 标注主题。
- 把项目插图放在 `content/projects/my-app/public/img/my-app/`，正文里写 `![结果示例](/img/my-app/result.webp)`。项目的 `public/` 下只收录 `img/`、`assets/` 和 `downloads/` 三个目录。各项目的公开资源共享站内路径，请用项目 ID 分目录。
- 完成后移除草稿中的 `draft: true`。先公开项目首页，再公开章节，也可以在同一次修改中一起完成。

## 开设分类和写博客

在 [分类配置](content/categories.yml) 中添加一个条目。分类 ID 决定网址，显示名称可以随时修改。首页按配置顺序展示前四个有文章的分类，博客页展示所有有文章的分类。

```yaml
reading:
  title: 读书笔记
  description: 摘记读过的书，写下值得再想一遍的问题。
  icon: book-open
```

运行 `npm run new -- blog reading/first-book "第一本书" "一段简短的介绍"`，或在 [独立文章目录](content/blog/) 新建 `first-book.md`。用下面的格式写作，日期改为实际发布日期。

```markdown
---
title: 第一本书
description: 一段简短的介绍
date: 2026-01-01
category: reading
keywords: [读书, 笔记]
---

## 为什么读这本书

从一个具体的问题写起。
```

正文从二级标题开始，页面标题由 `title` 生成。未填 `category` 时归入「随笔」。博客可以完全独立，也可以用 `project: my-app` 关联已收录的项目。放在项目目录内的博客会自动关联所属项目。

| 订阅范围 | 站内地址 |
| --- | --- |
| 教程、更新与博客 | `/feed.xml` |
| 所有博客 | `/blog/feed.xml` |
| 单个分类 | `/blog/category/<分类 ID>/feed.xml` |

## 检查与发布

```sh
npm run check
npm run preview
```

`npm run check` 生成静态页面并检查链接、锚点、站点地图、搜索和订阅。`npm run preview` 只打开上一次构建结果。可另开终端执行 `npm run test:ui`，检查桌面和移动端布局、交互和无障碍。浏览器测试使用本机 Chrome、Edge 或 Playwright Chromium，可用 `CHROME_PATH` 指定可执行文件。

在仓库的 **Settings → Pages → Build and deployment** 将发布源设为 **GitHub Actions**。[工作流](.github/workflows/pages.yml) 在推送到 `main` 时执行，检查通过后把 `dist/` 发布到 Pages。也可从 Actions 手动运行。

构建会根据 `GITHUB_REPOSITORY` 推断站点地址。用户站点使用 `https://<账号>.github.io/`，普通项目仓库使用 `https://<账号>.github.io/<仓库名>/`。在 Markdown 中写 `/projects/my-app/` 这样的站内路径即可，生成器自动补齐前缀。可用 `PAGES_REPOSITORY` 在本地模拟目标仓库，用 `SITE_URL` 覆盖完整站点地址。参阅 [GitHub Pages 站点类型](https://docs.github.com/zh/pages/getting-started-with-github-pages/what-is-github-pages)。

> **公开前检查**　公开仓库中的每次提交都可被查看，标记为草稿的源文件也一样。只提交允许公开的文字、图片、组件和下载材料。请在推送前核对改动，移除凭据、个人资料、真实数据和备份。共用的 `public/`、`assets/` 及项目的公开资源会直接进入站点。

站点插画由 ImageGen 生成。Nunito Sans、Caveat 字体和 Lucide 图标的许可文件随静态资源一并提供。
