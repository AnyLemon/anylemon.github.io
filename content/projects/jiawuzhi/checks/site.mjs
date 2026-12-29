import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { site } from '../../../../site.mjs'
import { rank } from '../../../../assets/search.mjs'
import { restock } from '../public/assets/jiawuzhi/workshop.mjs'

const read = file => readFileSync('dist/' + file,'utf8')
const index = JSON.parse(read('search.json'))

test('中文项目别名、常用问法与跨词检索', () => {
  const first = query => rank(index,query).find(r=>r.project==='家物志')
  assert.equal(first('家务志').url,site.base + '/projects/jiawuzhi/')
  assert.equal(first('JIAWUZHI').url,site.base + '/projects/jiawuzhi/')
  assert.equal(first('图解教程').url,site.base + '/projects/jiawuzhi/milk/')
  assert.equal(first('重置密码').section,'忘了管理员密码怎么办？')
  assert.ok(first('库存下限').url.startsWith(site.base + '/projects/jiawuzhi/shopping/'))
  assert.equal(first('Ｅｘｃｅｌ 导入').section,'通过 Excel 新增档案')
  assert.equal(rank(index,'NoResults-342c48re').length,0)
})

test('在线图解与离线文件共用 12 张模拟截图，按钮位置有效', () => {
  const file = read('projects/jiawuzhi/milk/index.html')
  assert.ok(file.includes(site.base + '/downloads/jiawuzhi-guide-v3.1.1.html'))
  const offline = read('downloads/jiawuzhi-guide-v3.1.1.html')
  const screens = JSON.parse(offline.match(/const scenes=(.+)/)[1])
  assert.equal(screens.length,12)
  for (const scene of screens) {
    const {x,y,width,height} = scene.box
    assert.ok(x>=0 && x+width<=390 && y>=0 && y+height<=844)
    assert.ok(scene.image.startsWith('iVBOR'))
  }
})

test('库存低于、等于、高于阈值和非法数量', () => {
  assert.match(restock(2,3,8),/补 6 盒/)
  assert.match(restock(3,3,8),/无需/)
  assert.match(restock(4,3,8),/无需/)
  assert.match(restock(2,3,2),/不低于/)
  assert.match(restock(-1,3,8),/整数/)
  assert.match(restock(NaN,3,8),/整数/)
})
