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
const routes = [...readFileSync('dist/sitemap.xml','utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => new URL(m[1]).pathname)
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
      clips:[...document.querySelectorAll('a, button:not([data-shot]), h1, h2, h3, .reader, .version,.shortcuts,.nav-row')].filter(n =>
        n.offsetWidth && n.scrollWidth - n.clientWidth > 3 && !n.closest('.walk-picture')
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
  await p.context().grantPermissions(['clipboard-read','clipboard-write'],{origin:base})
  await p.keyboard.press('Control+k')
  const search = p.locator('#search')
  await search.waitFor()
  const query = search.locator('input')
  await query.fill('家务志')
  await search.locator('[aria-selected=true] strong').filter({hasText:'家物志'}).waitFor()
  await query.fill('不存在的词ZZZ')
  await search.getByText('没找到相关内容',{exact:false}).waitFor()
  await query.fill('牛奶')
  await p.keyboard.press('ArrowDown')
  assert.equal(await query.getAttribute('aria-activedescendant'),'hit-1')
  await query.fill('重置密码')
  await audit(p,'搜索')
  await p.keyboard.press('Enter')
  await p.waitForURL('**/projects/jiawuzhi/faq/#*')
  assert.match(decodeURIComponent(p.url()),/忘了管理员密码/)
  await p.locator('.copy-code').first().click()
  assert.match(await p.evaluate(() => navigator.clipboard.readText()),/reset-admin/)
  await p.locator('.share').click()
  assert.equal(await p.evaluate(() => navigator.clipboard.readText()),base + '/projects/jiawuzhi/faq/')
  await p.locator('.theme').click()
  await p.reload()
  assert.equal(await p.locator('html').getAttribute('data-theme'),'dark')
  await p.keyboard.press('/')
  await search.waitFor()
  await p.keyboard.press('Escape')
  await search.waitFor({state:'hidden'})
  await p.locator('.theme').click()
  await at(p,'/tutorials/')
  const rows = p.locator('.article-row:visible')
  const total = await rows.count()
  await p.locator('[data-filter="新手入门"]').click()
  assert.ok(await rows.count() < total && await rows.count() >= 1)
  await p.reload()
  assert.ok(await rows.count() < total)
  await p.locator('[data-filter=""]').click()
  assert.equal(await rows.count(),total)
  await at(p,'/projects/jiawuzhi/shopping/')
  const stock = p.locator('.stock')
  await stock.locator('output').getByText(/补 6 盒/).waitFor()
  await stock.locator('input').first().fill('3')
  await stock.locator('output').getByText(/无需补货/).waitFor()
  await stock.locator('button').click()
  await stock.locator('output').getByText(/补 6 盒/).waitFor()
  await p.close()
  console.log('搜索、复制、主题、筛选和补货试算通过')
}

async function testWalk(width) {
  const page = await makePage(width)
  await at(page,'/projects/jiawuzhi/milk/')
  await page.getByText('第 1 / 12 步',{exact:true}).waitFor()
  if (width < 740) {
    await page.locator('.nav-toggle').click()
    await page.locator('#primary-menu.opened').waitFor()
    await page.keyboard.press('Escape')
    await page.locator('[aria-controls="side-nav"]').click()
    await page.locator('.sidenav.opened').waitFor()
    await page.locator('[aria-controls="toc-nav"]').click()
    await page.locator('.toc.opened nav > a').first().click()
    await page.waitForFunction(()=>!!location.hash && !document.querySelector('.opened'))
  }
  const walk = page.locator('.walk')
  await walk.scrollIntoViewIfNeeded()
  await walk.locator('.zoom').click()
  await page.locator('.enlarge[open]').waitFor()
  await page.keyboard.press('Escape')
  await page.keyboard.press('ArrowRight')
  await page.getByText('第 2 / 12 步',{exact:true}).waitFor()
  await page.locator('.step-back').click()
  for (let i=1; i<=12; i++) {
    await page.getByText('第 '+i+' / 12 步',{exact:true}).waitFor()
    await walk.locator('[data-shot] img').evaluate(img => img.decode())
    const box = await page.locator('.hot').boundingBox()
    const frame = await page.locator('.walk-picture').boundingBox()
    assert.ok(box.y >= frame.y - .5 && box.y+box.height<=frame.y+frame.height+.5, '步骤按钮越界 ' + width+'px step '+i)
    assert.ok(box.x >= frame.x - .5 && box.x+box.width<=frame.x+frame.width+.5)
    if (i<12) await page.locator('.hot').click()
  }
  await page.locator('.step-next').click()
  await page.getByText('第 1 / 12 步',{exact:true}).waitFor()
  await walk.locator('select').selectOption('8')
  await page.getByText('第 9 / 12 步',{exact:true}).waitFor()
  const [download] = await Promise.all([page.waitForEvent('download'),page.locator('.download').click()])
  assert.equal(download.suggestedFilename(),'jiawuzhi-guide-v3.1.1.html')
  assert.equal(await download.failure(),null)
  await at(page,'/downloads/jiawuzhi-guide-v3.1.1.html')
  for (let i=0; i<11; i++) await page.locator('#next').click()
  await page.locator('#next').getByText(/再练一次/).waitFor()
  await page.close()
  console.log('在线练习与离线图解通过',width,'px')
}

async function testRepoList() {
  const page = await makePage(1180)
  const fallback = {url:'https://github.com/'+site.owner+'/cached',name:'cached',language:'TypeScript'}
  const body = layout({path:'/projects/',title:'项目文档'},projectPage({...loadContent(),catalog:[fallback]}))
  await page.route(base + '/projects/',r => r.fulfill({contentType:'text/html; charset=utf-8',body}))
  const info = {owner:{login:site.owner}, name:'sample-project',private:false,fork:false,description:'<b>示例</b>'}
  await page.route('https://api.github.com/**', r => r.fulfill({json:[info,{...info,name:site.repo},{...info,name:'private',private:true},{...info,name:'fork',fork:true},{...info,name:'jiawuzhi'}]}))
  await at(page,'/projects/')
  await page.locator('[data-source="live"] .repo-card').waitFor()
  assert.equal(await page.locator('.repo-card').count(),1)
  assert.equal(await page.locator('.repo-card p').textContent(),'<b>示例</b>')
  assert.equal(await page.locator('.repo-card').getAttribute('href'),'https://github.com/'+site.owner+'/sample-project')
  await page.route('https://api.github.com/**', r => r.abort())
  await page.reload({waitUntil:'networkidle'})
  await page.locator('.project-card').first().waitFor()
  assert.equal(await page.locator('.repo-section').isVisible(),true)
  assert.equal(await page.locator('.repo-card h3 span').textContent(),'cached')
  assert.equal(await page.locator('.repo-section').getAttribute('data-source'),'snapshot')
  await page.close()
  console.log('公开项目入口与接口不可用时的阅读检查通过')
}

async function accessibility() {
  for (const width of [390,1366]) {
    const p = await makePage(width)
    for (const route of ['/','/projects/','/tutorials/','/blog/','/projects/jiawuzhi/milk/','/projects/jiawuzhi/windows/','/projects/jiawuzhi/shopping/']) {
      await at(p,route)
      if (route.includes('milk')) await p.locator('.step-number').getByText(/12 步/).waitFor()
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
  base=ready.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0]
  browser = await chromium.launch({executablePath,headless:true})
  await Promise.all([testControls(),testRepoList()])
  for (const w of [320,390,1280]) await testWalk(w)
  for (const chunk of [[320,390,600],[741,900,1024],[1280,1440]]) await Promise.all(chunk.map(testViews))
  await accessibility()
  assert.deepEqual(errors,[])
  assert.equal(axeIssues.size,0)
  console.log('浏览器测试完成')
} finally {
  await browser?.close()
  server?.kill()
}
