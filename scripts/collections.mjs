import { site } from '../site.mjs'
import { icon, esc, time, minutes, kindNames, iconTypes, artwork, profile, github } from './shared.mjs'

function projectBanner(project, list) {
  const links = project.shortcuts.length ?
    project.shortcuts.map(id => list.find(p => p.slug === id)) :
    list.filter(p => !p.home).slice(0,4)
  return `<article class="project-card${links.length ? '' : ' plain'}">
    <a href="${project.path}" class="project-main">
      <div class="project-art">${artwork(project)}</div>
      <div class="project-info">
        <div class="project-title"><h3>${esc(project.title)}</h3>
          ${project.version ? `<span class="version">${esc(project.version)}</span>` : ''}
        </div>
        <p>${esc(project.description)}</p>
        <span class="inline-link">查看文档 ${icon('arrow-right',17)}</span>
      </div>
    </a>
    ${links.length ? `<nav class="shortcuts" aria-label="${esc(project.title)}常用文档">
      ${links.map(p => `<a href="${p.path}"><span>${icon(p.icon,20)}</span>${esc(p.label)}${icon('chevron-right',16)}</a>`).join('')}
    </nav>` : ''}
  </article>`
}

function projectList(context, count) {
  return context.projects.slice(0, count).map(p => projectBanner(p, context.docs.get(p.project))).join('')
}

export function entries(list) {
  return `<div class="entries">${list.map(p => `<a class="entry" href="${p.path}" data-kind="${p.kind}">
    <span class="badge ${p.kind}">${icon(iconTypes[p.kind],15)}${kindNames[p.kind]}</span>
    <span class="entry-title">${esc(p.title)}</span>
    ${time(p.date)}${icon('arrow-up-right',18)}
  </a>`).join('')}</div>`
}

function heading(ico, name, href, label) {
  return `<div class="section-title"><h2>${icon(ico,27)}${name}</h2>
      <a class="more" href="${href}">${label} ${icon('arrow-right',17)}</a></div>`
}

export function homepage(context) {
  const recent = context.newest.filter(p => p.kind !== 'guide')
  return `<div class="wrap home">
    <section class="hero" aria-labelledby="headline">
      <div class="intro">
        <div class="signature"><span class="hand" lang="en">Hi, I'm ${esc(site.owner)}!</span>
          <svg viewBox="0 0 32 30" fill="none" aria-hidden="true"><path d="m5 13 2-9m5 13L23 6M16 23l11-2" stroke="currentColor" stroke-width="3.8" stroke-linecap="round"/></svg>
        </div>
        <h1 id="headline">项目文档与<span class="emphasis">开发笔记<svg viewBox="0 0 220 26" preserveAspectRatio="none" fill="none" aria-hidden="true"><path d="M5 18Q86-3 211 12M42 22Q110 10 196 20" stroke="#ffda3e" stroke-width="7" stroke-linecap="round"/></svg></span></h1>
        <p>在这里分享我的项目、使用教程和开发中的小发现。</p>
        <div class="actions">
          <a class="btn primary" href="/projects/">${icon('folder-open',20)}浏览项目</a>
          <a class="btn" href="/blog/">${icon('book-open',19)}阅读博客</a>
        </div>
      </div>
      <div class="desk"><img alt="" src="/img/desk.webp" width="1216" height="684" fetchpriority="high"></div>
    </section>
    <section class="home-section" id="projects">
      ${heading('folder','项目文档','/projects/','全部项目')}
      ${projectList(context,3)}
    </section>
    <section class="home-section recent">
      ${heading('notebook-pen','最近更新','/archive/','全部文章')}
      ${entries(recent.slice(0,6))}
    </section>
  </div>`
}

function sectionIntro(title, text, decoration) {
  return `<header class="section-intro"><div><h1>${title}</h1><p>${text}</p></div>${decoration || ''}</header>`
}

export function projectPage(context) {
  const hiddenRepos = [
    site.repo, ...site.exclude, ...context.projects.flatMap(p => [p.project, p.repo]).filter(Boolean),
  ]
  const exclude = new Set(hiddenRepos.map(name => name.toLowerCase()))
  const snapshot = (context.catalog || []).filter(r =>
    /^[a-zA-Z0-9_.-]+$/.test(r.name) && !exclude.has(r.name.toLowerCase()) && r.url === profile + '/' + r.name)
  const card = repo => `<a class="repo-card" target="_blank" rel="noopener noreferrer"${repo ? ` href="${esc(repo.url)}"` : ''}>
        <h3>${icon('book-marked',20)}<span>${repo ? esc(repo.name) : ''}</span>${icon('arrow-up-right',18)}</h3>
        <p>${repo ? esc(repo.description || '在 GitHub 查看项目说明') : ''}</p>
        <small>${repo ? esc([repo.language,repo.archived && '已归档'].filter(Boolean).join(' · ')) : ''}</small></a>`
  return `<div class="wrap index-page">
    ${sectionIntro('项目文档','从项目首页开始，也可以直接打开常用章节。',
        `<a class="btn github-more" href="${profile}?tab=repositories" target="_blank" rel="noopener noreferrer">${github}GitHub 仓库${icon('arrow-up-right',16)}</a>`)}
    ${projectList(context)}
    <section class="repo-section" data-source="snapshot" data-owner="${site.owner}" data-exclude="${esc(JSON.stringify(hiddenRepos))}" ${snapshot.length ? '' : 'hidden'}>
      <div class="section-title"><h2>${icon('folder-git-2',25)}更多公开项目</h2></div>
      <div class="repo-grid">${snapshot.map(card).join('')}</div>
      <template id="repo-template">${card()}</template>
    </section>
    <section class="home-section project-directory">
      <div class="section-title"><h2>${icon('book-open-text',25)}文档目录</h2></div>
      ${context.projects.map(p => {
        const groups = Map.groupBy(context.docs.get(p.project), d => d.group)
        return `<div class="directory">
          ${context.projects.length > 1 ? `<h3><a href="${p.path}">${esc(p.title)}</a></h3>` : ''}
          <div class="dir-grid">${Array.from(groups, ([group,items]) =>
            `<div class="dir-group"><h4>${esc(group)}</h4>${items.map(d =>
              `<a href="${d.path}">${icon(d.icon,17)}${esc(d.label)}</a>`).join('')}</div>`).join('')}
          </div></div>`
      }).join('')}
    </section>
  </div>`
}

const collectionInfo = {
  tutorial: ['使用教程', '从一件具体的小事开始，跟着步骤试一遍。'],
  note: ['博客', '写下做项目时的选择、遇到的问题和解决办法。'],
  all: ['全部文章', '按时间查找使用教程、开发笔记和版本更新。'],
}

export function collectionPage(context, type) {
  const [title, desc] = collectionInfo[type]
  const pages = context.newest.filter(p => type === 'all' ? p.kind !== 'guide' : p.kind === type)
  const grouped = type === 'all'
  const filters = [...new Set(pages.map(p => grouped ? kindNames[p.kind] : p.tag))]
  const genres = ['butter', 'mint', 'sky', 'coral']
  return `<div class="wrap index-page articles">
    ${sectionIntro(title, desc, `<a class="more" href="/feed.xml">${icon('rss',18)}RSS 订阅</a>`)}
    ${filters.length > 1 ? `<div class="filter" aria-label="文章分类" role="group">
      ${['全部', ...filters].map((tag,i) => `<button type="button" aria-pressed="${!i}" data-filter="${i ? esc(tag) : ''}">${esc(tag)}</button>`).join('')}
    </div>` : ''}
    <div class="article-list">
    ${pages.map((p,i) => {
      const name = context.docs.get(p.project)?.[0].title
      return `<a href="${p.path}" class="article-row" data-tag="${esc(grouped ? kindNames[p.kind] : p.tag)}">
        <span class="article-icon ${genres[i % genres.length]}">${icon(p.icon,26)}</span>
        <div><div class="mini-meta">${name ? `<span>${esc(name)}</span>` : ''}<span>${esc(grouped ? kindNames[p.kind] : p.tag)}</span>${time(p.date)}<span>${minutes(p)}</span></div>
        <h2>${esc(p.title)}</h2><p>${esc(p.description)}</p></div>${icon('arrow-up-right',22)}
      </a>`
    }).join('')}
    </div>
  </div>`
}
