import { constants, readdirSync, readFileSync, copyFileSync, cpSync, writeFileSync, mkdirSync, rmSync, lstatSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { site } from '../site.mjs'
import { loadContent } from './content.mjs'
import { layout, emptyPage } from './layout.mjs'
import { homepage, projectPage, collectionPage } from './collections.mjs'
import { reader } from './reader.mjs'
import { esc, url, kindNames } from './shared.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const out = join(root,'dist')
const write = (path, value) => {
  const output = join(out, path)
  mkdirSync(dirname(output), { recursive: true })
  writeFileSync(output, value)
}

// 允许多个项目共用目录，独占检查只用于实际文件。
export function mergeAssets(source, target) {
  mkdirSync(target, {recursive:true})
  for (const item of readdirSync(source, {withFileTypes:true})) {
    const from = join(source, item.name)
    const to = join(target, item.name)
    if (item.isDirectory()) mergeAssets(from, to)
    else if (item.isFile()) copyFileSync(from, to, constants.COPYFILE_EXCL)
    else throw new Error('不支持的公开资源类型 ' + from)
  }
}

function publicFiles(context) {
  cpSync('public', out, {recursive:true})
  cpSync('assets', join(out,'assets'), {recursive:true})
  // 只复制每个已发布项目明确放进 public 的素材。拒绝覆盖同名文件。
  for (const {project} of context.projects) {
    for (const target of ['assets','img','downloads']) {
      const dir = join(context.root,'projects',project,'public',target)
      if (existsSync(dir)) mergeAssets(dir,join(out,target))
    }
  }
  mkdirSync(join(out, 'fonts'), { recursive:true })
  for (const face of ['caveat','nunito-sans']) {
    const dir = 'node_modules/@fontsource-variable/' + face
    copyFileSync(dir + '/files/' + face + '-latin-wght-normal.woff2', join(out, 'fonts', face + '.woff2'))
    copyFileSync(dir + '/LICENSE', join(out,'fonts',face + '-license.txt'))
  }
  copyFileSync('node_modules/lucide-static/LICENSE',join(out,'assets','lucide-license.txt'))
  write('.nojekyll','')
}

export function searchIndex(context) {
  return context.newest.concat(context.projects).map(p => {
    const project = context.docs.get(p.project)?.[0]
    return {
      url:site.base + p.path, title:p.title, label:p.label, kind:kindNames[p.kind], project:project?.title || '',
      category:p.categoryTitle,
      priority:p.home ? [p.title,...p.keywords] : [p.title,p.label],
      keywords:[...new Set([...p.keywords, ...(project?.keywords || []),p.label,p.tag,p.categoryTitle])].join(' '),
      description:p.description, parts:p.parts,
    }
  })
}

export function feed(path, title, description, entries) {
  const items = entries.slice(0,30)
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>${esc(site.title + ' · ' + title)}</title><link>${url(path)}</link>
<description>${esc(description)}</description><language>zh-CN</language>
<atom:link href="${url(path + 'feed.xml')}" rel="self" type="application/rss+xml"/>
${items.map(p => `<item><title>${esc(p.title)}</title>
<link>${url(p.path)}</link><guid>${url(p.path)}</guid>
<category>${esc(p.categoryTitle || kindNames[p.kind])}</category>
<pubDate>${new Date(p.date + 'T00:00:00+08:00').toUTCString()}</pubDate>
<description>${esc(p.description)}</description></item>`).join('\n')}
</channel></rss>\n`
}

function syndication(context, paths) {
  write('feed.xml',feed('/',site.subtitle,site.description,context.newest.filter(p=>p.kind!=='guide')))
  write('blog/feed.xml',feed('/blog/','博客',site.description,context.posts))
  for (const c of context.categories.values()) write(c.path+'feed.xml',feed(c.path,c.title,c.description,c.items))
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map(p => `<url><loc>${url(p.path)}</loc>${p.date ? `<lastmod>${p.date}</lastmod>` : ''}</url>`).join('\n')}
</urlset>\n`)
  write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${url('/sitemap.xml')}\n`)
}

export function build() {
  process.chdir(root)
  const context = loadContent()
  if (existsSync('.local/public-catalog.json')) {
    context.catalog = JSON.parse(readFileSync('.local/public-catalog.json','utf8'))
  }
  const sections = [
    ['/', site.subtitle, homepage(context)],
    ['/projects/','项目文档',projectPage(context)],
    ['/tutorials/','使用教程',collectionPage(context,'tutorial')],
    ['/blog/','博客',collectionPage(context,'note')],
    ['/archive/','全部文章',collectionPage(context,'all')],
  ]
  if (existsSync(out)) {
    if (lstatSync(out).isSymbolicLink() || !existsSync(join(out,'.nojekyll'))) {
      throw new Error('dist 并非本项目生成的目录，请先核对')
    }
    rmSync(out, {recursive:true})
  }
  mkdirSync(out)
  write('.nojekyll','')
  publicFiles(context)
  const paths = []
  function add(page, body) {
    if (paths.some(p => p.path === page.path)) throw new Error('有重复页面 ' + page.path)
    paths.push(page)
    write(page.path + 'index.html', layout(page,body))
  }
  for (const [path, title, body] of sections) add({path,title,feed:path==='/blog/'?'/blog/feed.xml':undefined},body)
  for (const c of context.categories.values()) {
    add({path:c.path, title:c.title, description:c.description, feed:c.path+'feed.xml'},collectionPage(context,'note',c))
  }
  for (const page of context.pages) {
    if (page.kind === 'tutorial') page.nav = '/tutorials/'
    add(page, reader(page, context))
  }
  const errorPage = {error:true,title:'页面未找到',path:'/404.html'}
  write('404.html',layout(errorPage,emptyPage()))
  write('search.json',JSON.stringify(searchIndex(context)))
  syndication(context,paths)
  console.log(`生成 ${paths.length} 个页面，${context.projects.length} 个项目，${context.categories.size} 个博客分类，${context.posts.length} 篇博客。`)
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) build()
