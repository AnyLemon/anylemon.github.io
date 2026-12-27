import { readFileSync, copyFileSync, cpSync, writeFileSync, mkdirSync, rmSync, lstatSync, existsSync } from 'node:fs'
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

function publicFiles() {
  cpSync('public', out, {recursive:true})
  cpSync('assets', join(out,'assets'), {recursive:true})
  mkdirSync(join(out, 'fonts'), { recursive:true })
  for (const face of ['caveat','nunito-sans']) {
    const dir = 'node_modules/@fontsource-variable/' + face
    copyFileSync(dir + '/files/' + face + '-latin-wght-normal.woff2', join(out, 'fonts', face + '.woff2'))
    copyFileSync(dir + '/LICENSE', join(out,'fonts',face + '-license.txt'))
  }
  copyFileSync('node_modules/lucide-static/LICENSE',join(out,'assets','lucide-license.txt'))
  write('.nojekyll','')
}

function demoScreens() {
  // 离线图解是公开的模拟教程。从该文件提取示例图片，不访问应用或家庭数据目录。
  const raw = readFileSync('public/downloads/jiawuzhi-guide-v3.1.1.html','utf8')
  const data = JSON.parse(raw.match(/const scenes=(.+)/)[1])
  return data.map(({id,box,image,title,body,tip,status}, i) => {
    const src = '/img/guide/' + (i + 1) + '.png'
    write(src,Buffer.from(image,'base64'))
    return {id,src,box,title,body,tip,status}
  })
}

function searchIndex(context) {
  return context.newest.concat(context.projects).map(p => {
    const project = context.docs.get(p.project)?.[0]
    return {
      url:p.path, title:p.title, label:p.label, kind:kindNames[p.kind], project:project?.title || '',
      priority:p.home ? [p.title,...p.keywords] : [p.title,p.label],
      keywords:[...new Set([...p.keywords, ...(project?.keywords || []),p.label,p.tag])].join(' '),
      description:p.description, parts:p.parts,
    }
  })
}

function syndication(context, paths) {
  const items = context.newest.filter(p => p.kind !== 'guide').slice(0,30)
  write('feed.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>${esc(site.title + ' · ' + site.subtitle)}</title><link>${url('/')}</link>
<description>${esc(site.description)}</description><language>zh-CN</language>
<atom:link href="${url('/feed.xml')}" rel="self" type="application/rss+xml"/>
${items.map(p => `<item><title>${esc(p.title)}</title>
<link>${url(p.path)}</link><guid>${url(p.path)}</guid>
<category>${kindNames[p.kind]}</category>
<pubDate>${new Date(p.date + 'T00:00:00+08:00').toUTCString()}</pubDate>
<description>${esc(p.description)}</description></item>`).join('\n')}
</channel></rss>\n`)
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
  publicFiles()
  const screens = context.pages.some(p => p.widget === 'milk') ? demoScreens() : []
  const paths = []
  function add(page, body) {
    if (paths.some(p => p.path === page.path)) throw new Error('有重复页面 ' + page.path)
    paths.push(page)
    write(page.path + 'index.html', layout(page,body))
  }
  for (const [path, title, body] of sections) add({path,title},body)
  for (const page of context.pages) {
    if (page.kind === 'tutorial') page.nav = '/tutorials/'
    add(page, reader(page, context, screens))
  }
  const errorPage = {error:true,title:'页面未找到',path:'/404.html'}
  write('404.html',layout(errorPage,emptyPage()))
  write('search.json',JSON.stringify(searchIndex(context)))
  syndication(context,paths)
  console.log(`生成 ${paths.length} 个页面，${context.projects.length} 个项目，${context.pages.length} 篇内容，${screens.length} 步演示。`)
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) build()
