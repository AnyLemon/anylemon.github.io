import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { site } from '../site.mjs'
import { loadContent, parsePage, renderMarkdown } from '../scripts/content.mjs'
import { rank } from '../assets/search.mjs'
import { withBase } from '../scripts/layout.mjs'
import { pagesConfig } from '../site.mjs'
import { publicProjects, fetchProjects } from '../assets/projects.mjs'
import { projectPage } from '../scripts/collections.mjs'
import { parse as yaml } from 'yaml'

const read = file => readFileSync('dist/' + file,'utf8')
const files = readdirSync('dist',{recursive:true}).map(path => path.replaceAll('\\','/'))
const docs = loadContent()
const index = JSON.parse(read('search.json'))
const pages = files.filter(f => f.endsWith('.html') && !f.startsWith('downloads/'))
const pathOf = file => '/' + file.replace(/index\.html$/, '')
const match = (text,regex) => [...text.matchAll(regex)].map(m => m[1])

test('所有静态页面、图片、CSS 与章节链接可解析，文件名大小写一致', () => {
  const ids = new Map()
  for (const file of pages) {
    const html = read(file)
    const values = match(html,/\sid="([^"]+)"/g)
    assert.equal(new Set(values).size,values.length,file + ' 存在重复 id')
    ids.set(file,new Set(values))
    assert.equal(match(html,/(<h1\b)/g).length,1,file)
    assert.match(html, /<title>[^<]+<\/title>/)
    assert.doesNotMatch(html, /(?:\[\[组件\]\]|<h1>undefined)/)
    for (const img of match(html,/(<img\b[^>]*>)/g)) assert.match(img,/\balt="/,file)
  }
  const check = (file,ref) => {
    const u = new URL(ref,site.url + pathOf(file))
    if (u.origin !== site.origin) return
    assert.ok(u.pathname.startsWith(site.base + '/'),file + ' 站内链接缺少前缀 ' + ref)
    const target = decodeURIComponent(u.pathname.slice(site.base.length + 1)) + (u.pathname.endsWith('/') ? 'index.html' : '')
    assert.ok(files.includes(target),file + ' → ' + ref + ' 未找到文件')
    if (u.hash) {
      const id = decodeURIComponent(u.hash.slice(1))
      assert.ok(ids.get(target)?.has(id), file + ' → ' + target + '#' + id + ' 锚点缺失')
    }
  }
  for (const file of pages) {
    for (const ref of match(read(file),/\s(?:href|src)="([^"]+)"/g)) check(file,ref)
  }
  for (const css of files.filter(f => f.endsWith('.css'))) {
    for (const ref of match(read(css),/url\(['"]?([^)'"]+)/g)) check(css,ref)
  }
  for (const s of index) {
    check('index.html',s.url)
    for (const part of s.parts) if (part.id) check('index.html',s.url + '#' + part.id)
  }
})

test('目录、站点地图和 RSS 使用正确的公开地址', () => {
  const sitemap = read('sitemap.xml')
  const links = match(sitemap,/<loc>([^<]+)<\/loc>/g)
  assert.deepEqual(links.sort(), pages.filter(f=>f !== '404.html').map(f=>site.url + pathOf(f)).sort())
  assert.equal(docs.pages.length,index.length)
  for (const p of docs.pages) {
    assert.ok(links.includes(site.url + p.path))
    assert.ok(index.some(hit=>hit.url===site.base+p.path))
  }
  const feed = read('feed.xml')
  for (const p of docs.newest.filter(p=>p.kind!=='guide').slice(0,30)) assert.ok(feed.includes('<guid>' + site.url + p.path + '</guid>'))
  assert.doesNotMatch(feed, /Invalid Date/)
  assert.ok(read('robots.txt').includes(site.url + '/sitemap.xml'))
})

test('不执行 Markdown 内的 HTML，略过草稿并生成唯一章节锚点', () => {
  const res = renderMarkdown('## 开始\n\n## 开始\n\n<img src=x onerror=alert(1)>')
  assert.deepEqual(res.toc.map(t=>t.id),['开始','开始-2'])
  assert.doesNotMatch(res.html,/<img/)
  assert.equal(parsePage('---\ndraft: true\n---\n草稿','blog/test.md'),undefined)
  const raw = '---\ntitle: 第二个项目\ndate: 2026-12-27\ndescription: 首页\n---\n## 概览'
  assert.equal(parsePage(raw,'projects/next-project/index.md').path,'/projects/next-project/')
  assert.throws(()=>parsePage(raw,'projects/../index.md'))
})

test('公开仓库过滤及去重规则，不导入仓库内容', () => {
  const repo = {name:'my-repo',private:false,fork:false,owner:{login:site.owner}}
  const rows = [repo,...[{private:true},{fork:true},{disabled:true},{owner:{login:'unrelated'}},{name:site.repo},{name:'Demo-App'},{name:'../'}, {name:'foo/bar'}].map(p=>({...repo,...p}))]
  const result = publicProjects(rows,site.owner,[site.repo,'demo-app'])
  assert.deepEqual(result.map(r=>r.url),['https://github.com/'+site.owner+'/my-repo'])
})

test('只部署静态站点，流水线配置有效', () => {
  const workflow = yaml(readFileSync('.github/workflows/pages.yml','utf8'))
  assert.equal(workflow.jobs.build.steps.at(-1).with.path,'dist')
  assert.equal(workflow.jobs.deploy.needs,'build')
  assert.deepEqual(workflow.on.push.branches,['main'])
  for (const file of files) {
    assert.ok(!/(?:^|\/)(?:node_modules|\.git|\.env|\.local|data|backups|photos)(\/|$)|\.(?:sqlite|zip|pem|key)$/i.test(file),file)
  }
  assert.ok(existsSync('dist/.nojekyll'))
})

test('公开仓库列表完整翻页，重复项目只渲染一次，接口异常不返回半份列表', async () => {
  const repo = {owner:{login:site.owner}, name:'sample', private:false, fork:false}
  const page1 = Array.from({length:100},(_,i)=>({...repo,name:'repo-'+i}))
  const page2 = [page1.at(-1),{...repo,name:'new-name',description:'<b>标题</b>'},{...repo,private:true}]
  let blocked = false
  async function request(url,opts) {
    const target = new URL(url)
    assert.equal(target.hostname,'api.github.com')
    assert.equal(opts.credentials,'omit')
    assert.deepEqual(opts.headers,{})
    if (target.searchParams.get('page') === '1') return Response.json(page1,{headers:{link:'<https://api.github.com/>; rel="next"'}})
    if (blocked) return new Response(null,{status:403})
    return Response.json(page2)
  }
  const catalog = await fetchProjects(site.owner,[],{request})
  assert.equal(catalog.length,101)
  assert.equal(catalog.at(-1).name,'new-name')
  const html = projectPage({...docs, catalog})
  assert.ok(html.includes('&lt;b&gt;标题&lt;/b&gt;'))
  assert.ok(!html.includes('<b>标题</b>'))
  blocked = true
  await assert.rejects(fetchProjects(site.owner,[],{request}),/403/)
})


test('博客与分类 RSS 按时间列出对应文章，搜索包含分类', () => {
  function checkFeed(path,posts) {
    const content = read(path.slice(1)+'feed.xml')
    assert.ok(content.includes('href="'+site.url+path+'feed.xml"'))
    assert.deepEqual(match(content,/<guid>([^<]+)<\/guid>/g),posts.slice(0,30).map(p=>site.url+p.path))
  }
  checkFeed('/blog/',docs.posts)
  for (const c of docs.categories.values()) {
    checkFeed(c.path,c.items)
    const html = read(c.path.slice(1)+'index.html')
    const hits = rank(index,c.title)
    for (const p of docs.posts) {
      assert.equal(html.includes('href="'+site.base+p.path+'"'),p.category===c.key)
      if (p.category===c.key) assert.ok(hits.some(h=>h.url.split('#')[0]===site.base+p.path))
    }
  }
  assert.equal(rank(index,'NoResults-342c48re').length,0)
})

test('用户站与项目站分别生成根路径和子路径，代码、页内链接和外链保持原样', () => {
  assert.equal(pagesConfig('User/User.github.io').url,'https://user.github.io')
  assert.equal(pagesConfig('User/manuals').url,'https://user.github.io/manuals')
  assert.equal(pagesConfig('User/manuals','https://example.org/notes/').base,'/notes')
  assert.throws(()=>pagesConfig('User/..'))
  assert.equal(withBase('<a href="/blog/"><img src="/img/a.svg"></a>','/manuals'),
    '<a href="/manuals/blog/"><img src="/manuals/img/a.svg"></a>')
  const saved = '<a href="//example.org">x</a><a href="#top">y</a><code>href="/img/"</code>'
  assert.equal(withBase(saved,'/manuals'),saved)
})

for (const p of docs.projects) {
  const checks = '../content/projects/'+p.project+'/checks/site.mjs'
  if (existsSync(new URL(checks,import.meta.url))) await import(checks)
}
