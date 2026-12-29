---
title: 网站换了子目录，为什么图片全丢了？
label: 静态网站的资源路径
description: 用浏览器里的 URL 构造器，比较三种资源路径在不同页面上会指向哪里。
date: 2026-12-28
icon: code-xml
category: dev
order: 2
keywords: [静态网站, 相对链接, URL, 子目录, 404]
---

首页能打开，文章里的图片却都显示不出来。遇到这种情况，可以先在浏览器里打开一张坏图，看看地址栏里少了哪一段。

## 在控制台复现

假设站点放在 `/books/` 下，文章地址以 `/start/` 结尾。在浏览器控制台试试这三行。

```js
const page = new URL('https://example.org/books/start/')
new URL('/img/map.svg', page).pathname
new URL('../img/map.svg', page).pathname
```

第一种写法会得到 `/img/map.svg`，开头的斜杠让路径从域名根目录算起。第二种得到 `/books/img/map.svg`，它先退回一级目录，恰好找到了站点里的图片。

## 先确定谁在解析路径

把同一段文章再往下放一级，第二种写法也会失效。可以在生成页面时统一加上站点前缀，让同一张图在所有页面上都使用 `/books/img/map.svg`。

样式表里还有个细节。假设样式表位于 `/books/assets/site.css`，里面的 `url(../img/map.svg)` 会以样式表的位置为准。换一篇文章并不会改变它。

## 用两页做回归检查

本地预览时也挂一个子目录。先从首页点进文章，再把文章链接粘贴到新标签页里直接打开。检查站标、正文字体、插图和搜索。最后再故意访问一个不存在的深层地址，确认错误页上的「返回首页」也能用。
