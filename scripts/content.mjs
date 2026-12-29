import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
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
  const segments = file.replace(/\.md$/,'').split('/')
  const [collection, first, second] = segments
  const scoped = collection === 'projects' && second === 'blog' && segments.length === 4
  const blog = collection === 'blog' || scoped
  const slug = segments.at(-1)
  const home = !blog && slug === 'index'
  if (segments.length !== (scoped ? 4 : collection === 'blog' ? 2 : 3) ||
      !['projects','blog'].includes(collection) || (blog && ['index','category'].includes(slug)) ||
      segments.some(s => !slugPattern.test(s))) throw new Error('无效的页面路径 ' + file)
  const kind = blog ? 'note' : meta.kind || 'guide'
  const project = collection === 'projects' ? first : meta.project
  if (project && !slugPattern.test(project)) throw new Error(file + ' 的项目 ID 无效')
  if (blog && meta.category && !slugPattern.test(meta.category)) throw new Error(file + ' 的分类 ID 无效')
  if (!Object.hasOwn(kindNames, kind) || (home && kind !== 'guide') || (!blog && kind === 'note')) throw new Error(file + ' 的 kind 无效')
  for (const field of ['title','description','date']) {
    if (typeof meta[field] !== 'string' || !meta[field].trim()) throw new Error(file + ' 缺少 ' + field)
  }
  if (!/^\d{4}-\d\d-\d\d$/.test(meta.date) || new Date(meta.date).toISOString().slice(0, 10) !== meta.date) throw new Error('日期格式应为 YYYY-MM-DD ' + file)
  if (meta.repo && !/^[\w.-]+$/.test(meta.repo)) throw new Error(file + ' 的 repo 应为 GitHub 仓库名')
  if (meta.art && !/^\/img\/(?:[\w-]+\/)*[\w-]+\.(svg|png|jpe?g|webp)$/i.test(meta.art)) throw new Error(file + ' 的 art 应为 /img/ 下的图片')
  if (meta.component && (blog || !slugPattern.test(meta.component))) throw new Error(file + ' 的组件名错误')
  if (meta.shortcuts && (!Array.isArray(meta.shortcuts) || meta.shortcuts.some(s=>!slugPattern.test(s)))) throw new Error(file + ' 的 shortcuts 应为章节 ID 列表')
  if (meta.keywords && !Array.isArray(meta.keywords)) throw new Error(file + ' 的 keywords 应为列表')
  const path = blog ? '/blog/' + slug + '/' : '/projects/' + first + '/' + (home ? '' : slug + '/')
  const rendered = renderMarkdown(match[2], file)
  return {
    ...rendered, path, home, kind, project, slug, file,
    title: meta.title, description: meta.description, date: meta.date,
    label: meta.label || meta.title, group: meta.group || '使用文档',
    icon: meta.icon || (blog ? 'pen-line' : 'book-open'), order: Number(meta.order || 0),
    keywords: meta.keywords || [], tag: meta.tag || kindNames[kind], art: meta.art,
    version: meta.version, shortcuts: meta.shortcuts || [], component:meta.component, repo:meta.repo,
    category: blog ? meta.category || 'notes' : undefined,
    minutes: meta.minutes || rendered.minutes,
  }
}

function readPages(root) {
  const pages = []
  function readFrom(folder) {
    const dir = join(root,folder)
    if (!existsSync(dir)) return
    for (const entry of readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))) {
      if (!entry.isFile() || !entry.name.endsWith('.md')) continue
      const file = folder + '/' + entry.name
      const p = parsePage(readFileSync(join(root,file),'utf8'),file)
      if (!p) continue
      if (p.component) {
        const marker = '<p>[[组件]]</p>'
        if (p.html.split(marker).length !== 2) throw new Error(file + ' 需要一个 [[组件]] 标记')
        const block = readFileSync(join(dir,'components',p.component+'.html'),'utf8')
        p.html = p.html.replace(marker, () => block)
        for (const part of p.parts) part.body = part.body.replace('[[组件]]','')
      }
      pages.push(p)
    }
  }
  readFrom('blog')
  if (existsSync(join(root,'projects'))) {
    for (const entry of readdirSync(join(root,'projects'), {withFileTypes:true})) {
      if (!entry.isDirectory() || entry.name.startsWith('.')) continue
      const folder='projects/'+entry.name
      readFrom(folder)
      readFrom(folder+'/blog')
    }
  }
  return pages
}

export function loadContent(root = 'content') {
  const pages = readPages(root)
  const paths = new Set()
  for (const page of pages) {
    if (paths.has(page.path)) throw new Error('页面地址重复 ' + page.path + '，请修改文件名')
    paths.add(page.path)
  }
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
  const settings = join(root, 'categories.yml')
  const spec = existsSync(settings) ? yaml(readFileSync(settings,'utf8')) || {} : {}
  const posts = newest.filter(p => p.kind === 'note')
  const grouped = Map.groupBy(posts,p => p.category)
  const categories = new Map()
  for (const key of new Set([...Object.keys(spec), ...grouped.keys()])) {
    if (!slugPattern.test(key)) throw new Error('无效分类 ID ' + key)
    if (!grouped.has(key)) continue
    const props = Object.hasOwn(spec,key) ? spec[key] : {}
    const title = props.title || (key === 'notes' ? '随笔' : key)
    const category = { key, title, icon:props.icon || 'notebook-pen', description:props.description || title + '分类下的文章。',
      path:'/blog/category/' + key + '/', items:grouped.get(key) }
    icon(category.icon)
    categories.set(key,category)
    for (const post of category.items) {
      post.categoryTitle = title
      post.feed = category.path + 'feed.xml'
    }
  }
  return { root, pages, projects, docs, newest, posts, categories }
}
