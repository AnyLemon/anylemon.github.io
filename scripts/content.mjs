import { readFileSync, readdirSync } from 'node:fs'
import { posix } from 'node:path'
import MarkdownIt from 'markdown-it'
import { parse as yaml } from 'yaml'
import { esc, icon, kindNames, slugPattern } from './shared.mjs'

const md = new MarkdownIt({ html: false, typographer: false })
md.renderer.rules.table_open = () => '<div class="table-wrap" tabindex="0" role="region" aria-label="内容表格"><table>'
md.renderer.rules.table_close = () => '</table></div>'
md.renderer.rules.fence = (tokens, i) => {
  const block = tokens[i]
  return `<div class="snippet"><div><span>${esc(block.info.trim() || '示例')}</span>
    <button class="copy-code" type="button">${icon('copy',15)}<span>复制</span></button></div>
    <pre tabindex="0" role="region" aria-label="${esc(block.info.trim() || '示例')} 代码"><code>${esc(block.content.trimEnd())}</code></pre></div>`
}
md.renderer.rules.heading_close = (tokens, i) => {
  const id = tokens[i].meta.id
  return `<a class="anchor" href="#${id}" aria-label="本节链接">#</a></${tokens[i].tag}>\n`
}
md.renderer.rules.link_open = (tokens, i, options, env, renderer) => {
  const token = tokens[i]
  if (token.attrGet('href')?.startsWith('/downloads/')) token.attrSet('download', '')
  return renderer.renderToken(tokens, i, options)
}

const inlineText = token => (token.children || []).map(t => t.content).join('')
export function renderMarkdown(source, file = '') {
  const tokens = md.parse(source, {})
  const toc = []
  const parts = [{ title: '', id: '', body: '' }]
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]
    if (t.type === 'heading_open') {
      if (t.tag === 'h1') throw new Error('标题已由 front matter 生成，正文请从 ## 开始 ' + file)
      const title = inlineText(tokens[i + 1])
      const base = title.toLowerCase().replace(/[^\p{Letter}\p{Number}]+/gu, '-').replace(/^-|-$/g,'') || 'section'
      let id = base
      let suffix = 1
      while (parts.some(p => p.id === id)) id = base + '-' + ++suffix
      t.attrSet('id', id)
      tokens[i + 2].meta = { id }
      parts.push({ title, id, body: '' })
      if (t.tag === 'h2') toc.push({ title, id })
    } else if (t.type === 'inline' && tokens[i-1]?.type !== 'heading_open') {
      parts.at(-1).body += ' ' + inlineText(t)
    } else if (t.type === 'fence') parts.at(-1).body += ' ' + t.content
  }
  const size = parts.reduce((n, p) => {
    p.body = p.body.replace(/\s+/g, ' ').trim()
    return n + p.body.length
  }, 0)
  const html = md.renderer.render(tokens, md.options, {})
  return { html, toc, parts, minutes: Math.max(1, Math.ceil(size / 370)) }
}

export function parsePage(raw, file) {
  const match = raw.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
  if (!match) throw new Error(file + ' 缺少开头的 YAML 信息')
  const meta = yaml(match[1])
  if (meta.draft) return
  const [collection, first, second, extra] = file.replace(/\.md$/,'').split('/')
  const blog = collection === 'blog'
  const slug = blog ? first : second
  const home = !blog && slug === 'index'
  if (extra || (blog && (second || slug === 'index')) || (!blog && collection !== 'projects') ||
      !slugPattern.test(first) || !slug || !slugPattern.test(slug)) throw new Error('无效的页面路径 ' + file)
  const kind = blog ? 'note' : meta.kind || 'guide'
  const project = blog ? meta.project : first
  if (!Object.hasOwn(kindNames, kind) || (home && kind !== 'guide') || (!blog && kind === 'note')) throw new Error(file + ' 的 kind 无效')
  for (const field of ['title','description','date']) {
    if (typeof meta[field] !== 'string' || !meta[field].trim()) throw new Error(file + ' 缺少 ' + field)
  }
  if (!/^\d{4}-\d\d-\d\d$/.test(meta.date) || new Date(meta.date).toISOString().slice(0, 10) !== meta.date) throw new Error('日期格式应为 YYYY-MM-DD ' + file)
  if (meta.repo && !/^[\w.-]+$/.test(meta.repo)) throw new Error(file + ' 的 repo 应为 GitHub 仓库名')
  if (meta.art && !/^\/img\/[\w.-]+$/.test(meta.art)) throw new Error(file + ' 的 art 应为 /img/ 下的图片')
  if (meta.widget && !['milk','stock'].includes(meta.widget)) throw new Error(file + ' 组件名错误')
  if (meta.keywords && !Array.isArray(meta.keywords)) throw new Error(file + ' 的 keywords 应为列表')
  const path = blog ? '/blog/' + slug + '/' : '/projects/' + first + '/' + (home ? '' : slug + '/')
  const rendered = renderMarkdown(match[2], file)
  return {
    ...rendered, path, home, kind, project, slug, file,
    title: meta.title, description: meta.description, date: meta.date,
    label: meta.label || meta.title, group: meta.group || '使用文档',
    icon: meta.icon || (blog ? 'pen-line' : 'book-open'), order: Number(meta.order || 0),
    keywords: meta.keywords || [], tag: meta.tag || kindNames[kind], art: meta.art,
    version: meta.version, shortcuts: meta.shortcuts || [], widget: meta.widget, repo: meta.repo,
    minutes: meta.minutes || rendered.minutes,
  }
}

export function loadContent(root = 'content') {
  const pages = readdirSync(root, {recursive:true}).filter(f => f.endsWith('.md')).sort()
    .map(file => parsePage(readFileSync(posix.join(root, file), 'utf8'), file.replaceAll('\\','/'))).filter(Boolean)
  const projects = pages.filter(p => p.home).sort((a,b) => a.order - b.order)
  const docs = new Map()
  for (const project of projects) {
    const list = pages.filter(p => p.project === project.project && p.kind !== 'note')
      .sort((a,b) => Number(b.home) - Number(a.home) || a.order - b.order)
    for (const s of project.shortcuts) {
      if (!list.some(p => p.slug === s)) throw new Error(project.file + ' 没有找到快捷链接 ' + s)
    }
    docs.set(project.project, list)
  }
  for (const p of pages) {
    if (p.project && !docs.has(p.project)) throw new Error('缺少项目首页 ' + p.project + '/index.md')
    icon(p.icon)
  }
  const newest = pages.filter(p => !p.home).sort((a,b) =>
    b.date.localeCompare(a.date) || a.order - b.order || a.file.localeCompare(b.file))
  return { pages, projects, docs, newest }
}
