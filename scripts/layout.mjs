import { site } from '../site.mjs'
import { esc, github, icon, profile, url } from './shared.mjs'

const menu = [
  ['/', '首页'], ['/projects/', '项目文档'], ['/tutorials/', '使用教程'], ['/blog/', '博客'],
]
const brand = `<a class="brand" href="/" aria-label="${esc(site.title)} 首页"><img src="/img/lemon.svg" width="42" height="42" alt="">${esc(site.title)}</a>`

function header(page) {
  const active = page.nav || menu.find(([path]) => path !== '/' && page.path.startsWith(path))?.[0] || page.path
  return `<a class="skip" href="#main">跳到正文</a>
    <header class="site-header"><div class="wrap nav-row">
      ${brand}
      <nav aria-label="主导航" id="primary-menu">
        ${menu.map(([path,title]) => `<a href="${path}" ${active === path ? 'aria-current="page"' : ''}>${title}</a>`).join('')}
      </nav>
      <div class="tools">
        <button type="button" class="search-open" aria-label="搜索全站" aria-keyshortcuts="Control+k Meta+k /" data-search>
          ${icon('search',18)}<span>搜索全站</span><kbd data-key>Ctrl K</kbd>
        </button>
        <a class="icon-btn github" href="${profile}" target="_blank" rel="noopener noreferrer" title="${site.owner} 的 GitHub" aria-label="在新窗口访问 GitHub">${github}</a>
        <button class="icon-btn theme" type="button" aria-label="切换深浅主题">${icon('moon',21)}${icon('sun',22)}</button>
        <button type="button" class="icon-btn nav-toggle" aria-haspopup="false" aria-controls="primary-menu" aria-expanded="false" aria-label="打开导航">${icon('menu',24)}${icon('x',24)}</button>
      </div>
    </div></header>`
}

function searchDialog() {
  return `<dialog id="search" aria-label="搜索全站" class="search-dialog">
    <div class="search-bar">${icon('search',23)}
      <input type="search" placeholder="搜索项目、教程或博客…" autocomplete="off" aria-label="搜索关键词" aria-controls="hits" aria-autocomplete="list" aria-expanded="true" role="combobox" autofocus maxlength="100">
      <button type="button" data-close aria-label="关闭搜索"><kbd>Esc</kbd>${icon('x',20)}</button>
    </div>
    <div class="search-caption" role="status"></div>
    <div id="hits" role="listbox" aria-label="搜索结果"></div>
    <div class="search-foot"><span><kbd>↑</kbd><kbd>↓</kbd> 选择</span><span><kbd>↵</kbd> 打开</span><span><kbd>Esc</kbd> 关闭</span></div>
  </dialog>`
}

export function withBase(html, base = site.base) {
  if (!base) return html
  // 仅改写元素属性，保留正文里的示例路径、同页锚点和站外地址。
  return html.replace(/<[a-z][^>]*>/gi, tag =>
    tag.replace(/(\s(?:href|src)=["'])\/(?!\/)/gi, (_, key) => key + base + '/'))
}

export function layout(page, content) {
  const title = page.path === '/' ? site.title + ' · ' + site.subtitle : page.title + ' · ' + site.title
  const description = page.description || site.description
  return withBase(`<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#fcfbf6">
<meta name="color-scheme" content="light dark">
<meta name="author" content="${site.owner}">
${page.error ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${esc(url(page.path))}">`}
<link rel="icon" type="image/svg+xml" href="/img/lemon.svg">
<link rel="alternate" type="application/rss+xml" title="${esc(site.title)} 更新" href="${page.feed || '/feed.xml'}">
<meta property="og:type" content="${page.kind ? 'article' : 'website'}">
<meta property="og:locale" content="zh_CN">
<meta property="og:site_name" content="${esc(site.title)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url(page.path))}">
<meta property="og:image" content="${url('/img/desk.webp')}">
<link rel="preload" href="/fonts/nunito-sans.woff2" as="font" type="font/woff2" crossorigin>
<script>try{const t=localStorage.getItem('theme');document.documentElement.dataset.theme=t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light'}catch{}</script>
<link rel="stylesheet" href="/assets/site.css">
<link rel="stylesheet" href="/assets/pages.css">
<link rel="stylesheet" href="/assets/reader.css">
<link rel="stylesheet" href="/assets/responsive.css">
<link rel="stylesheet" href="/assets/shelf.css">
<noscript><style>.interactive,.filter,.mobile-reader,.tools,.copy-code,.share,.toc-tools{display:none!important}#primary-menu{display:flex;position:static;flex-direction:row;gap:10px;padding:0}.nav-row{flex-wrap:wrap;justify-content:center;gap:0 1em}.site-header{position:static;height:auto;padding:12px 0}#primary-menu a{height:38px;padding:0}</style></noscript>
<script type="module" src="/assets/app.mjs"></script>
</head>
<body id="top">
${header(page)}
<main id="main" tabindex="-1">${content}</main>
<footer class="site-foot"><div class="wrap">
  <span>© ${new Date().getFullYear()} ${esc(site.title)}</span>
  <div>
    <a href="/feed.xml">${icon('rss',16)}RSS 订阅</a>
    <a href="${profile}/${site.repo}" target="_blank" rel="noopener noreferrer">网站源码${icon('arrow-up-right',15)}</a>
    <a href="#top">回到顶部${icon('arrow-up',16)}</a>
  </div>
</div></footer>
${searchDialog()}
<div class="toast" role="status"></div>
</body></html>`)
}

export function crumbs(pairs) {
  return `<nav class="crumbs" aria-label="面包屑导航"><a href="/">首页</a>${pairs.map(([link,name]) =>
   `${icon('chevron-right',14)}${link ? `<a href="${link}">${esc(name)}</a>` : `<span>${esc(name)}</span>`}`
  ).join('')}</nav>`
}

export function emptyPage() {
  return `<section class="wrap missing"><img src="/img/lemon.svg" width="92" height="92" alt="">
    <span class="hand">404</span><h1>没找到这个页面</h1>
    <p>链接可能已经变了，试试搜索项目名或功能名称。</p>
    <div class="actions"><a href="/" class="btn primary">${icon('arrow-left',18)}返回首页</a>
    <button type="button" data-search class="btn">${icon('search',18)}搜索全站</button></div></section>`
}
