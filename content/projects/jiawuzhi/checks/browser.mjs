import assert from 'node:assert/strict'

export async function testProject(makePage,at) {
  const p = await makePage(1366)
  await at(p,'/projects/jiawuzhi/shopping/')
  const stock = p.locator('.stock')
  await stock.locator('output').getByText(/补 6 盒/).waitFor()
  await stock.locator('input').first().fill('3')
  await stock.locator('output').getByText(/无需补货/).waitFor()
  await stock.locator('button').click()
  await stock.locator('output').getByText(/补 6 盒/).waitFor()
  await p.close()
  for (const w of [320,390,1280]) await testWalk(w,makePage,at)
}

async function testWalk(width,makePage,at) {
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
