import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { site } from '../site.mjs'
import { loadContent, parsePage, renderMarkdown } from '../scripts/content.mjs'
import { rank } from '../assets/search.mjs'
import { restock } from '../assets/workshop.mjs'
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
    assert.doesNotMatch(html, /(?:\[\[练习\]\]|<h1>undefined)/)
    for (const img of match(html,/(<img\b[^>]*>)/g)) assert.match(img,/\balt="/,file)
  }
  const check = (file,ref) => {
    const u = new URL(ref,site.url + pathOf(file))
    if (u.origin !== site.url) return
    const target = decodeURIComponent(u.pathname.slice(1)) + (u.pathname.endsWith('/') ? 'index.html' : '')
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
    assert.ok(index.some(hit=>hit.url===p.path))
  }
  const feed = read('feed.xml')
  for (const p of docs.newest.filter(p=>p.kind!=='guide').slice(0,30)) assert.ok(feed.includes('<guid>' + site.url + p.path + '</guid>'))
  assert.doesNotMatch(feed, /Invalid Date/)
  assert.ok(read('robots.txt').includes(site.url + '/sitemap.xml'))
})

test('中文项目别名、常用问法与跨词检索', () => {
  const first = query => rank(index,query).find(r=>r.project==='家物志')
  assert.equal(first('家务志').url,'/projects/jiawuzhi/')
  assert.equal(first('JIAWUZHI').url,'/projects/jiawuzhi/')
  assert.equal(first('图解教程').url,'/projects/jiawuzhi/milk/')
  assert.equal(first('重置密码').section,'忘了管理员密码怎么办？')
  assert.ok(first('库存下限').url.startsWith('/projects/jiawuzhi/shopping/'))
  assert.equal(first('Ｅｘｃｅｌ 导入').section,'通过 Excel 新增档案')
  assert.equal(rank(index,'NoResults-342c48re').length,0)
})

test('模拟截图及 12 个按钮的位置完整，离线文件自带图片', () => {
  const file = read('projects/jiawuzhi/milk/index.html')
  const screens = JSON.parse(file.match(/id="steps">(.+?)<\/script>/)[1])
  const offline = read('downloads/jiawuzhi-guide-v3.1.1.html')
  const original = JSON.parse(offline.match(/const scenes=(.+)/)[1])
  assert.equal(screens.length,12)
  for (const [i,scene] of screens.entries()) {
    const {x,y,width,height} = scene.box
    assert.ok(x>=0 && x+width<=390 && y>=0 && y+height<=844)
    assert.equal(readFileSync('dist' + scene.src).toString('base64'),original[i].image)
  }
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

test('库存低于、等于、高于阈值和非法数量', () => {
  assert.match(restock(2,3,8),/补 6 盒/)
  assert.match(restock(3,3,8),/无需/)
  assert.match(restock(4,3,8),/无需/)
  assert.match(restock(2,3,2),/不低于/)
  assert.match(restock(-1,3,8),/整数/)
  assert.match(restock(NaN,3,8),/整数/)
})

test('公开仓库过滤及去重规则，不导入仓库内容', () => {
  const repo = {name:'my-repo',private:false,fork:false,owner:{login:site.owner}}
  const rows = [repo,...[{private:true},{fork:true},{disabled:true},{owner:{login:'unrelated'}},{name:site.repo},{name:'JiaWuZhi'},{name:'../'}, {name:'foo/bar'}].map(p=>({...repo,...p}))]
  const result = publicProjects(rows,site.owner,[site.repo,'jiawuzhi'])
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
