import assert from 'node:assert/strict'

export async function testProject(makePage, at) {
  const page = await makePage(390)
  try {
    await at(page,'/projects/guanyi/coins/')
    const fig = page.locator('.change-pair:visible')
    for (const [values,result] of [['977777','乾 → 姤'],['777779','乾 → 夬'],['789698','既济 → 震']]) {
      await page.locator('input[value="'+values+'"]').check()
      assert.equal(await fig.count(),1)
      assert.equal(await fig.locator('b').textContent(),result)
      const rows = await fig.locator('.pair-rows i').evaluateAll(items=>items.map(i=>i.classList.contains('split')))
      const expected = [...values].reverse().flatMap(v=>['68'.includes(v),'89'.includes(v)])
      assert.deepEqual(rows,expected)
    }
    await at(page,'/projects/guanyi/reading/')
    const photos = page.locator('.prose a[aria-haspopup="dialog"]')
    assert.equal(await photos.count(),2)
    for (const link of await photos.all()) {
      await link.click()
      const dialog = page.locator('.photo-view[open]')
      await dialog.locator('img').evaluate(img=>img.decode())
      await dialog.locator('button').click()
    }
    console.log('三组动爻、手机原图和返回阅读检查通过')
  } finally {
    await page.close()
  }
}
