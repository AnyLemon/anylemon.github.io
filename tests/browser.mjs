import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { once } from 'node:events'
import { site } from '../site.mjs'
import { loadContent } from '../scripts/content.mjs'
import { projectPage } from '../scripts/collections.mjs'
import { layout } from '../scripts/layout.mjs'

const executablePath = [
  process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/chromium',
].find(f => f && existsSync(f))
const docs = loadContent()
const routes = [...readFileSync('dist/sitemap.xml','utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => new URL(m[1]).pathname.slice(site.base.length))
const errors = []
const axeIssues = new Set()
let browser, server, base
const at = (page,path) => page.goto(base + path,{waitUntil:'load'})
async function makePage(width,height = 860) {
  const page = await browser.newPage({viewport:{width,height},locale:'zh-CN',reducedMotion:'reduce',colorScheme:'light'})
  page.setDefaultTimeout(6000)
  page.on('pageerror', e => errors.push(e.message))
  page.on('response', r => {
    if (r.status()>=400 && r.url() !== base + '/404.html') errors.push(r.url()+' '+r.status())
  })
  await page.route('https://api.github.com/**', route => route.fulfill({json:[]}))
  return page
}

async function audit(page,label) {
  if (!await page.evaluate(() => !!window.axe)) await page.addScriptTag({path:resolve('node_modules/axe-core/axe.min.js')})
  const results = await page.evaluate(async () => {
    const data = await window.axe.run(document, {runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa']})
    return data.violations.flatMap(v => v.nodes.slice(0,3).map(n => [v.id,n.target.join(' '),n.failureSummary].join(' ')))
  })
  for (const result of results) axeIssues.add(label + ' ' + result)
}

async function dimensions(page) {
  const size = await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].filter(img => img.src).map(img => img.decode()))
    return {
      overflow:document.documentElement.scrollWidth - innerWidth,
      clips:[...document.querySelectorAll('a, button, h1, h2, h3, .reader, .version,.shortcuts,.nav-row')].filter(n =>
        n.offsetWidth && n.scrollWidth - n.clientWidth > 3 && !n.closest('.interactive')
      ).map(n => [n.className,n.textContent.slice(0,24)]),
    }
  })
  const key = page.viewportSize().width+' '+page.url()
  if (size.overflow > 0) errors.push(key + ' 溢出 ' + size.overflow)
  if (size.clips.length) errors.push(key + ' ' + JSON.stringify(size.clips))
}
async function testViews(width) {
  const page = await makePage(width)
  for (const path of [...routes,'/404.html']) {
    await at(page,path)
    await dimensions(page)
  }
  await page.close()
  console.log('布局与资源通过',width, 'px ·',routes.length + 1,'页')
}

async function testControls() {
  const p = await makePage(1366)
  await at(p,'/')
  if (docs.projects.length>1) {
    const cards = p.locator('.books .book')
    assert.equal(await cards.count(), Math.min(docs.projects.length,3))
    for (const [i,project] of docs.projects.slice(0,3).entries()) {
      const card = cards.nth(i)
      assert.equal(await card.locator('.book-main').getAttribute('href'),site.base+project.path)
      if (project.shortcuts.length) assert.equal(await card.locator('nav a').first().getAttribute('href'),site.base+project.path+project.shortcuts[0]+'/')
    }
  }
  await p.context().grantPermissions(['clipboard-read','clipboard-write'],{origin:new URL(base).origin})
  await p.keyboard.press('Control+k')
  const search = p.locator('#search')
  await search.waitFor()
  const query = search.locator('input')
  if (docs.pages.length>1) {
    await search.locator('[role=option]').nth(1).waitFor()
    await p.keyboard.press('ArrowDown')
    assert.equal(await query.getAttribute('aria-activedescendant'),'hit-1')
  }
  await query.fill('不存在的词ZZZ')
  await search.getByText('没找到相关内容',{exact:false}).waitFor()
  const sample = docs.pages.find(p=>p.html.includes('class="copy-code"')) || docs.pages[0]
  if (sample) {
    await query.fill(sample.title)
    await search.locator('[aria-selected=true] strong').filter({hasText:sample.title}).waitFor()
    await audit(p,'搜索')
    await p.keyboard.press('Enter')
    await p.waitForURL(base + sample.path)
    if (await p.locator('.copy-code').count()) {
      const code = await p.locator('.snippet code').first().textContent()
      await p.locator('.copy-code').first().click()
      assert.equal((await p.evaluate(() => navigator.clipboard.readText())).replaceAll('\r',''),code)
    }
    await p.locator('.share').click()
    assert.equal(await p.evaluate(() => navigator.clipboard.readText()),base + sample.path)
  } else await p.keyboard.press('Escape')
  await p.locator('.theme').click()
  await p.reload()
  assert.equal(await p.locator('html').getAttribute('data-theme'),'dark')
  await p.keyboard.press('/')
  await search.waitFor()
  await p.keyboard.press('Escape')
  await search.waitFor({state:'hidden'})
  await p.locator('.theme').click()
  const withImage = docs.pages.find(page=>page.html.includes('><img src="/img/'))
  if (withImage) {
    await at(p,withImage.path)
    const photo = p.locator('.prose a[aria-haspopup="dialog"]').first()
    await photo.click()
    await p.locator('dialog.photo-view[open] img').evaluate(img=>img.decode())
    assert.equal(await p.locator('dialog.photo-view a').getAttribute('href'),await photo.evaluate(a=>a.href))
    await p.keyboard.press('Escape')
    await p.locator('dialog.photo-view').waitFor({state:'hidden'})
  }
  for (const path of ['/tutorials/','/archive/']) {
    await at(p,path)
    const rows = p.locator('.article-row:visible')
    const total = await rows.count()
    const filters = p.locator('[data-filter]')
    if (await filters.count()>1) {
      await filters.nth(1).click()
      assert.ok(await rows.count() < total && await rows.count() >= 1)
      await p.reload()
      assert.ok(await rows.count() < total)
      await filters.first().click()
      assert.equal(await rows.count(),total)
    }
    const project = p.locator('#project-filter')
    if (await project.count()) {
      const [id] = await project.selectOption({index:1})
      await p.reload()
      assert.ok(await rows.count()>0 && await rows.count()<total)
      assert.ok(await rows.evaluateAll((rows,id)=>rows.every(r=>r.dataset.project===id),id))
    }
  }
  await at(p,'/blog/')
  assert.equal(await p.locator('.topic').count(),docs.categories.size)
  for (const c of docs.categories.values()) {
    await p.locator('.topic[href="'+site.base+c.path+'"]').click()
    await p.waitForURL(base+c.path)
    assert.equal(await p.locator('.article-row').count(),c.items.length)
    assert.equal(await p.locator('.section-intro .more').getAttribute('href'),site.base+c.path+'feed.xml')
    await p.locator('.article-row').first().click()
    await p.waitForURL(base+c.items[0].path)
    assert.equal(await p.locator('.blog-project').count(),c.items[0].project?1:0)
    await at(p,'/blog/')
  }
  await p.close()
  console.log('搜索、复制、主题、筛选、分类与订阅入口通过')
}

async function testRepoList() {
  const page = await makePage(1180)
  const fallback = {url:'https://github.com/'+site.owner+'/cached',name:'cached',language:'TypeScript'}
  const body = layout({path:'/projects/',title:'项目文档'},projectPage({...loadContent(),catalog:[fallback]}))
  await page.route(base + '/projects/',r => r.fulfill({contentType:'text/html; charset=utf-8',body}))
  const info = {owner:{login:site.owner}, name:'sample-project',private:false,fork:false,description:'<b>示例</b>'}
  await page.route('https://api.github.com/**', r => r.fulfill({json:[info,{...info,name:site.repo},{...info,name:'private',private:true},{...info,name:'fork',fork:true},...docs.projects.map(p=>({...info,name:p.project}))]}))
  await at(page,'/projects/')
  await page.locator('[data-source="live"] .repo-card').waitFor()
  assert.equal(await page.locator('.repo-card').count(),1)
  assert.equal(await page.locator('.repo-card p').textContent(),'<b>示例</b>')
  assert.equal(await page.locator('.repo-card').getAttribute('href'),'https://github.com/'+site.owner+'/sample-project')
  await page.route('https://api.github.com/**', r => r.abort())
  await page.reload({waitUntil:'networkidle'})
  await page.locator('.section-intro').waitFor()
  assert.equal(await page.locator('.repo-section').isVisible(),true)
  assert.equal(await page.locator('.repo-card h3 span').textContent(),'cached')
  assert.equal(await page.locator('.repo-section').getAttribute('data-source'),'snapshot')
  await page.close()
  console.log('公开项目入口与接口不可用时的阅读检查通过')
}

async function accessibility() {
  for (const width of [390,1366]) {
    const p = await makePage(width)
    const samples = [docs.posts[0],...docs.projects,docs.categories.values().next().value,
      docs.pages.find(p=>p.html.includes('class="copy-code"')),...docs.pages.filter(p=>p.component)]
    const paths = new Set(['/','/projects/','/tutorials/','/blog/','/archive/',...samples.filter(Boolean).map(p=>p.path)])
    for (const route of paths) {
      await at(p,route)
      for (const mode of ['light','dark']) {
        await p.evaluate(mode=>document.documentElement.dataset.theme=mode,mode)
        await audit(p,width+' '+mode+' '+route)
      }
    }
    await p.close()
  }
  if (axeIssues.size) console.log([...axeIssues].join('\n'))
  console.log('无障碍自动检查结果',axeIssues.size)
}

try {
  server=spawn(process.execPath,['scripts/serve.mjs','--preview'],{env:{...process.env,PORT:'0'},windowsHide:true})
  const [ready]=await once(server.stdout,'data')
  base=ready.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0] + site.base
  browser = await chromium.launch({executablePath,headless:true})
  await Promise.all([testControls(),testRepoList()])
  for (const p of docs.projects) {
    const checks = '../content/projects/'+p.project+'/checks/browser.mjs'
    if (existsSync(new URL(checks,import.meta.url))) await (await import(checks)).testProject(makePage,at)
  }
  for (const chunk of [[320,390,600],[741,900,1024],[1280,1440]]) await Promise.all(chunk.map(testViews))
  await accessibility()
  assert.deepEqual(errors,[])
  assert.equal(axeIssues.size,0)
  console.log('浏览器测试完成')
} finally {
  await browser?.close()
  server?.kill()
}
