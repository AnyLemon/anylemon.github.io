import { esc, icon, kindNames, minutes, profile, time } from './shared.mjs'
import { crumbs } from './layout.mjs'

function sidebar(p, project, entries, category, context) {
  const name = category ? category.title : project.title
  const link = category ? category.path : project.path
  const groups = Map.groupBy(entries, q => category ? '本分类文章' : q.group)
  return `<aside class="sidenav" id="side-nav">
    <nav aria-label="${esc(name)}文章目录">
      <a href="${link}" class="side-title">
        ${!category && project.art ? `<img src="${esc(project.art)}" width="42" height="42" alt="">` : icon(category?.icon || project.icon,26)}
        ${esc(name)}
      </a>
      ${Array.from(groups, ([group,list]) => `<div class="side-group"><p>${esc(group)}</p>
        ${list.map(item => `<a href="${item.path}" ${item === p ? 'aria-current="page"' : ''}>${icon(item.icon,17)}<span>${esc(item.label)}</span></a>`).join('')}
      </div>`).join('')}
      ${category ? `<div class="side-group"><p>博客分类</p>${[...context.categories.values()].map(c=>
        `<a href="${c.path}"${c===category?' aria-current="location"':''}>${icon(c.icon,17)}${esc(c.title)}</a>`).join('')}
        <a href="${category.path}feed.xml">${icon('rss',16)}订阅本分类</a></div>` : ''}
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

export function reader(page, context) {
  const blog = page.kind === 'note'
  const docs = context.docs.get(page.project)
  const project = docs?.[0]
  const category = context.categories.get(page.category)
  const entries = blog ? category.items : docs
  const trail = blog ? [['/blog/','博客'], [category.path,category.title]]
    : [['/projects/','项目文档'], ...(page.home ? [] : [[project.path,project.title]]), [null, page.home ? page.title : page.label]]
  const content = page.html
  const toc = tocContent(page)
  const related = page.home ? context.posts.filter(p=>p.project===page.project).slice(0,3) : []
  return `<div class="reading-progress" aria-hidden="true"></div>
    <div class="mobile-reader">
      <button type="button" aria-controls="side-nav" aria-expanded="false">${icon('panel-left',18)}文章目录</button>
      ${toc ? `<button type="button" aria-controls="toc-nav" aria-expanded="false">本页大纲${icon('chevron-down',16)}</button>` : ''}
    </div>
    <div class="wrap reading-layout">
      ${sidebar(page,project,entries,category,context)}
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
        ${related.length ? `<nav class="related-notes" aria-label="项目相关文章">
          <strong>${icon('notebook-pen',18)}相关文章</strong>
          ${related.map(p=>`<a href="${p.path}">${esc(p.title)} ${icon('arrow-right',16)}</a>`).join('')}
        </nav>` : ''}
        ${content.includes('<img') ? `<dialog class="photo-view" aria-label="查看原图">
          <div><a target="_blank" rel="noopener noreferrer">打开原图 ${icon('arrow-up-right',16)}</a>
          <button data-close type="button" aria-label="关闭原图">${icon('x',22)}</button></div>
          <img alt="">
        </dialog>` : ''}
        ${blog && project ? `<a class="blog-project" href="${project.path}">${icon('book-open',19)}查看${esc(project.title)}文档 ${icon('arrow-right',17)}</a>` : ''}
        ${entries.length>1 ? pager(entries,page) : ''}
      </article>
      <aside class="toc" id="toc-nav"><nav aria-label="本页大纲">
        ${toc ? `<strong>${icon('list',18)}本页大纲</strong>${toc}` : ''}
        <div class="toc-tools"><button type="button" class="print">${icon('printer',16)}打印文章</button><a href="#top">${icon('arrow-up',16)}回到顶部</a></div>
      </nav></aside>
    </div>`
}
