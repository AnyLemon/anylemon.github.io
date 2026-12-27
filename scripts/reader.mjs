import { esc, icon, json, kindNames, minutes, profile, time } from './shared.mjs'
import { crumbs } from './layout.mjs'

function sidebar(p, project, entries) {
  const name = p.kind === 'note' ? '博客' : project.title
  const link = p.kind === 'note' ? '/blog/' : project.path
  const groups = Map.groupBy(entries, q => p.kind === 'note' ? '开发笔记' : q.group)
  return `<aside class="sidenav" id="side-nav">
    <nav aria-label="${esc(name)}文章目录">
      <a href="${link}" class="side-title">
        ${p.kind !== 'note' && project.art ? `<img src="${esc(project.art)}" width="42" height="42" alt="">` : icon('notebook-pen',26)}
        ${esc(name)}
      </a>
      ${Array.from(groups, ([group,list]) => `<div class="side-group"><p>${esc(group)}</p>
        ${list.map(item => `<a href="${item.path}" ${item === p ? 'aria-current="page"' : ''}>${icon(item.icon,17)}<span>${esc(item.label)}</span></a>`).join('')}
      </div>`).join('')}
      ${p.kind !== 'note' && project.repo ? `<a class="repo-link" href="${profile}/${project.repo}" target="_blank" rel="noopener noreferrer">查看仓库${icon('arrow-up-right',15)}</a>` : ''}
    </nav>
  </aside>`
}

function tocContent(page) {
  return page.toc.map(({id,title}) => `<a href="#${id}">${esc(title)}</a>`).join('')
}

function pager(entries, p) {
  const idx = entries.indexOf(p)
  return `<nav class="pager" aria-label="前后文章">${[-1,1].map(n => {
    const other = entries[idx + n]
    if (!other) return ''
    const prev = n === -1
    return `<a href="${other.path}" class="${prev ? 'prev' : 'next'}">
      <span>${prev ? icon('arrow-left',16) + '上一篇' : '下一篇' + icon('arrow-right',16)}</span>
      <strong>${esc(other.home ? '项目概览' : other.title)}</strong></a>`
  }).join('')}</nav>`
}

function milk(data) {
  return `<section class="walk" aria-label="模拟操作">
    <div class="walk-picture"><div class="walk-frame">
      <button type="button" data-shot aria-label="放大示例截图"><img src="${data[0].src}" width="390" height="844" alt="${esc(data[0].title)}"></button>
      <button type="button" class="hot" aria-label="点此继续"></button>
    </div></div>
    <div class="walk-content">
      <div class="walk-select">
        <select aria-label="跳转到步骤">${data.map((step,i) => `<option value="${i}">${String(i+1).padStart(2,'0')} / ${data.length}　${esc(step.title)}</option>`).join('')}</select>
        <span class="step-number"></span>${icon('chevron-down',15)}
      </div>
      <progress aria-label="练习进度" max="${data.length}" value="1"></progress>
      <div class="walk-text" aria-live="polite"><h3></h3><p></p><p class="walk-tip"></p><strong></strong></div>
      <div class="walk-buttons">
        <button class="step-back icon-btn" type="button" aria-label="上一步" disabled>${icon('arrow-left')}</button>
        <button type="button" class="step-next btn primary"><span>下一步</span>${icon('arrow-right',17)}</button>
        <button type="button" class="zoom icon-btn" aria-label="放大示例截图" title="放大示例截图">${icon('zoom-in',19)}</button>
      </div>
    </div>
    <dialog class="enlarge" aria-label="示例截图">
      <button type="button" data-close aria-label="关闭大图">${icon('x',23)}</button>
      <img width="390" height="844" alt="示例">
    </dialog>
    <script type="application/json" id="steps">${json(data)}</script>
  </section>
  <a class="download" href="/downloads/jiawuzhi-guide-v3.1.1.html" download>${icon('download',17)}下载离线图解（HTML，含打印版）</a>`
}
function stock() {
  return `<form class="stock" aria-label="试算采购数量">
    <h3>${icon('shopping-basket',20)}算一算要补多少盒</h3>
    <div>${[['可用库存',2],['库存下限',3],['常备数量',8]].map(([name,value],i) => `<label>${name}<input type="number" inputmode="numeric" value="${value}" min="${i === 2 ? 1 : 0}" max="1000000" step="1" required></label>`).join('')}</div>
    <p><output aria-live="polite"></output><button type="reset">重置</button></p>
  </form>`
}

export function reader(page, context, scenes) {
  const blog = page.kind === 'note'
  const docs = context.docs.get(page.project)
  const project = docs?.[0]
  const entries = blog ? context.newest.filter(p => p.kind === 'note') : docs
  const trail = blog ? [['/blog/','博客'], [null,page.tag]]
    : [['/projects/','项目文档'], ...(page.home ? [] : [[project.path,project.title]]), [null, page.home ? page.title : page.label]]
  const content = page.html.replace('<p>[[练习]]</p>', () => page.widget === 'milk' ? milk(scenes) : stock())
  if (page.widget && content === page.html) throw new Error('请为组件添加 [[练习]] 标记 ' + page.file)
  const toc = tocContent(page)
  return `<div class="reading-progress" aria-hidden="true"></div>
    <div class="mobile-reader">
      <button type="button" aria-controls="side-nav" aria-expanded="false">${icon('panel-left',18)}文章目录</button>
      ${toc ? `<button type="button" aria-controls="toc-nav" aria-expanded="false">本页大纲${icon('chevron-down',16)}</button>` : ''}
    </div>
    <div class="wrap reading-layout">
      ${sidebar(page,project,entries)}
      <article class="reader">
        ${crumbs(trail)}
        <h1>${esc(page.title)}</h1>
        <div class="reader-meta">
          ${page.home && page.version ? `<span class="version">${esc(page.version)}</span>` : `<span class="badge ${page.kind}">${kindNames[page.kind]}</span>`}
          ${time(page.date)}<span>${minutes(page)}</span>
          <button class="share" type="button" aria-label="复制文章链接" title="复制文章链接">${icon('link',17)}<span>复制链接</span></button>
        </div>
        <p class="lead">${esc(page.description)}</p>
        <div class="prose">${content}</div>
        ${blog && project ? `<a class="blog-project" href="${project.path}">${icon('book-open',19)}查看${esc(project.title)}文档 ${icon('arrow-right',17)}</a>` : ''}
        ${pager(entries,page)}
      </article>
      <aside class="toc" id="toc-nav"><nav aria-label="本页大纲">
        ${toc ? `<strong>${icon('list',18)}本页大纲</strong>${toc}` : ''}
        <div class="toc-tools"><button type="button" class="print">${icon('printer',16)}打印文章</button><a href="#top">${icon('arrow-up',16)}回到顶部</a></div>
      </nav></aside>
    </div>`
}
