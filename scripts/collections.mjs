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
    ${links.length ? `<nav class="shortcuts${links.some(p=>p.label.length>5)?' long-labels':''}" aria-label="${esc(project.title)}常用文档">
      ${links.map(p => `<a href="${p.path}"><span>${icon(p.icon,20)}</span>${esc(p.label)}${icon('chevron-right',16)}</a>`).join('')}
    </nav>` : ''}
  </article>`
}

function projectList(context, count) {
  return context.projects.slice(0, count).map(p => projectBanner(p, context.docs.get(p.project))).join('')
}

const palettes = ['butter', 'mint', 'sky', 'coral']
function categoriesGrid(context, current, limit) {
  if (!context.categories.size) return '<p class="empty-list">暂时没有公开文章。</p>'
  return `<nav class="topics" aria-label="博客分类">${Array.from(context.categories.values()).slice(0,limit).map((c,i) =>
    `<a href="${c.path}" class="topic"${c===current?' aria-current="page"':''}>
      <span class="topic-icon ${palettes[i%palettes.length]}">${icon(c.icon,22)}</span>
      <span>${esc(c.title)}<small>${c.items.length} 篇文章</small></span>${icon('arrow-up-right',17)}
    </a>`).join('')}</nav>`
}

function featured(context) {
  if (!context.projects.length) return `<a href="/projects/" class="empty-list">浏览公开项目 ${icon('arrow-right',17)}</a>`
  if (context.projects.length>1) {
    return `<div class="books">${context.projects.slice(0,3).map(p => {
      const chapters = context.docs.get(p.project)
      const first = chapters.find(d=>d.slug===p.shortcuts[0]) || chapters.find(d=>!d.home)
      return `<article class="book">
        <a class="book-main" href="${p.path}">
          <div class="book-art">${artwork(p)}</div>
          <div class="book-title"><h3>${esc(p.title)}</h3>${p.version?`<span class="version">${esc(p.version)}</span>`:''}</div>
          <p>${esc(p.description)}</p>
        </a>
        <nav aria-label="${esc(p.title)}文档">
          ${first?`<a href="${first.path}">${icon(first.icon,16)}${esc(first.label)}</a>`:''}
          <a href="${p.path}">查看文档 ${icon('arrow-right',16)}</a>
        </nav>
      </article>`
    }).join('')}</div>`
  }
  return `<div class="featured">${context.projects.slice(0,3).map(p =>
    `<a class="project-main" href="${p.path}">
      <div class="project-art">${artwork(p)}</div>
      <div class="project-info">
        <div class="project-title"><h3>${esc(p.title)}</h3>${p.version?`<span class="version">${esc(p.version)}</span>`:''}</div>
        <p>${esc(p.description)}</p>
        <span class="inline-link">查看文档 ${icon('arrow-right',17)}</span>
      </div>
    </a>`).join('')}</div>`
}

export function entries(list,context) {
  return `<div class="entries">${list.map(p => `<a class="entry" href="${p.path}" data-kind="${p.kind}">
    <span class="badge ${p.kind}">${icon(iconTypes[p.kind],15)}${esc([context.docs.get(p.project)?.[0].title,p.categoryTitle || kindNames[p.kind]].filter(Boolean).join(' · '))}</span>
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
        <h1 id="headline">项目文档与<span class="emphasis">个人博客<svg viewBox="0 0 220 26" preserveAspectRatio="none" fill="none" aria-hidden="true"><path d="M5 18Q86-3 211 12M42 22Q110 10 196 20" stroke="#ffda3e" stroke-width="7" stroke-linecap="round"/></svg></span></h1>
        <p>${esc(site.intro).replace('。','。<br class="mobile-break">')}</p>
        <div class="actions">
          <a class="btn primary" href="/projects/">${icon('folder-open',20)}浏览项目</a>
          <a class="btn" href="/blog/">${icon('book-open',19)}阅读博客</a>
        </div>
      </div>
      <div class="desk"><img alt="" src="/img/desk.webp" width="1216" height="684" fetchpriority="high"></div>
    </section>
    <div class="shelves${context.projects.length>1?' multi':''}">
      <section id="projects">
        ${heading('folder','项目文档','/projects/','全部项目')}
        ${featured(context)}
      </section>
      <section>
        ${heading('library','博客分类','/blog/','全部博客')}
        ${categoriesGrid(context,null,4)}
      </section>
    </div>
    ${recent.length ? `<section class="home-section recent">
      ${heading('notebook-pen','最近更新','/archive/','全部文章')}
      ${entries(recent.slice(0,6),context)}
    </section>` : ''}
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
    ${projectList(context) || '<p class="empty-list">项目手册还在整理，可以先到 GitHub 浏览公开仓库。</p>'}
    <section class="repo-section" data-source="snapshot" data-owner="${site.owner}" data-exclude="${esc(JSON.stringify(hiddenRepos))}" ${snapshot.length ? '' : 'hidden'}>
      <div class="section-title"><h2>${icon('folder-git-2',25)}更多公开项目</h2></div>
      <div class="repo-grid">${snapshot.map(card).join('')}</div>
      <template id="repo-template">${card()}</template>
    </section>
    ${context.projects.length ? `<section class="home-section project-directory">
      <div class="section-title"><h2>${icon('book-open-text',25)}文档目录</h2></div>
      ${context.projects.map(p => {
        const groups = Map.groupBy(context.docs.get(p.project), d => d.group)
        return `<div class="directory">
          <h3><a href="${p.path}">${esc(p.title)}</a></h3>
          <div class="dir-grid">${Array.from(groups, ([group,items]) =>
            `<div class="dir-group"><h4>${esc(group)}</h4>${items.map(d =>
              `<a href="${d.path}">${icon(d.icon,17)}${esc(d.label)}</a>`).join('')}</div>`).join('')}
          </div></div>`
      }).join('')}
    </section>` : ''}
  </div>`
}

const collectionInfo = {
  tutorial: ['使用教程', '从一件具体的小事开始，跟着步骤试一遍。'],
  note: ['博客', '按主题阅读文章，也可以单独订阅感兴趣的分类。'],
  all: ['全部文章', '按时间查找文档、使用教程、博客和版本更新。'],
}

export function collectionPage(context, type, category) {
  const [title, desc] = category ? [category.title,category.description] : collectionInfo[type]
  const grouped = type === 'all'
  const blog = type === 'note'
  const pages = category?.items || context.newest.filter(p => grouped || p.kind === type)
  const filters = blog ? [] : [...new Set(pages.map(p => grouped ? kindNames[p.kind] : p.tag))]
  const projects = context.projects.filter(d => pages.some(p => p.project === d.project))
  const feed = blog ? (category?.path || '/blog/') + 'feed.xml' : '/feed.xml'
  return `<div class="wrap index-page articles">
    ${category?`<a class="more back-blog" href="/blog/">${icon('arrow-left',16)}全部博客</a>`:''}
    ${sectionIntro(esc(title), esc(desc), `<a class="more" href="${feed}">${icon('rss',18)}${category?'订阅本分类':'RSS 订阅'}</a>`)}
    ${blog ? categoriesGrid(context,category) : ''}
    ${filters.length > 1 || projects.length > 1 ? `<div class="filter" aria-label="筛选文章" role="group">
      ${filters.length > 1 ? ['全部', ...filters].map((tag,i) => `<button type="button" aria-pressed="${!i}" data-filter="${i ? esc(tag) : ''}">${esc(tag)}</button>`).join('') : ''}
      ${projects.length > 1 ? `<select aria-label="按项目筛选" id="project-filter">
        <option value="">全部项目</option>${projects.map(p=>`<option value="${p.project}">${esc(p.title)}</option>`).join('')}
      </select>` : ''}
    </div>` : ''}
    <div class="article-list">
    ${pages.map((p,i) => {
      const name = context.docs.get(p.project)?.[0].title
      return `<a href="${p.path}" class="article-row" data-project="${p.project || ''}" data-tag="${esc(grouped ? kindNames[p.kind] : p.tag)}">
        <span class="article-icon ${palettes[i % palettes.length]}">${icon(p.icon,26)}</span>
        <div><div class="mini-meta">${name ? `<span>${esc(name)}</span>` : ''}<span>${esc(p.categoryTitle || (grouped ? kindNames[p.kind] : p.tag))}</span>${time(p.date)}<span>${minutes(p)}</span></div>
        <h2>${esc(p.title)}</h2><p>${esc(p.description)}</p></div>${icon('arrow-up-right',22)}
      </a>`
    }).join('')}
    ${!pages.length && !blog ? '<p class="empty-list">暂时没有公开文章。</p>' : ''}
    <p class="empty-list" id="no-matches" hidden>没有匹配的文章。<button type="button">清除筛选</button></p>
    </div>
  </div>`
}
