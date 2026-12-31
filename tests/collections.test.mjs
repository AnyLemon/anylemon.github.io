import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve, sep } from 'node:path'
import { loadContent } from '../scripts/content.mjs'
import { homepage, collectionPage, projectPage } from '../scripts/collections.mjs'
import { reader } from '../scripts/reader.mjs'
import { mergeAssets, searchIndex } from '../scripts/build.mjs'
import { rank } from '../assets/search.mjs'

function fixture(t) {
  const local = resolve('.local')
  mkdirSync(local,{recursive:true})
  const root = mkdtempSync(join(local,'test-content-'))
  t.after(()=>{
    if (resolve(root).startsWith(local + sep + 'test-content-')) rmSync(root,{recursive:true})
  })
  return root
}

test('可合并已有的素材目录，遇到同名文件时保留原件并报错', t => {
  const root = fixture(t)
  const from = join(root,'input')
  const out = join(root,'assets')
  for (const dir of [from,out]) mkdirSync(join(dir,'icons'),{recursive:true})
  writeFileSync(join(out,'icons','original.svg'),'original')
  writeFileSync(join(from,'icons','new.svg'),'new')
  mergeAssets(from,out)
  assert.equal(readFileSync(join(out,'icons','new.svg'),'utf8'),'new')
  writeFileSync(join(from,'icons','new.svg'),'replacement')
  assert.throws(()=>mergeAssets(from,out),{code:'EEXIST'})
  assert.equal(readFileSync(join(out,'icons','new.svg'),'utf8'),'new')
  assert.equal(readFileSync(join(out,'icons','original.svg'),'utf8'),'original')
})

test('空站、独立博客和两个项目可以按需组合，分类不依赖项目名', t => {
  const root = fixture(t)
  function page(path,title,fields='') {
    const file = join(root,path)
    mkdirSync(dirname(file),{recursive:true})
    writeFileSync(file,`---\ntitle: ${title}\ndescription: 测试内容\ndate: 2026-01-01\n${fields}\n---\n## 说明\n\n正文`)
  }
  const empty = loadContent(root)
  assert.deepEqual(searchIndex(empty),[])
  assert.ok(homepage(empty).includes('/projects/'))
  writeFileSync(join(root,'categories.yml'),'news:\n  title: 见闻\nempty:\n  title: 尚无文章\n')
  page('blog/post.md','独立博客','category: news')
  const onlyBlog = loadContent(root)
  assert.deepEqual([...onlyBlog.categories.keys()],['news'])
  assert.ok(!reader(onlyBlog.posts[0],onlyBlog).includes('class="blog-project"'))
  assert.ok(homepage(onlyBlog).includes('/blog/category/news/'))
  for (const project of ['alpha','beta']) {
    page('projects/'+project+'/index.md',project,'shortcuts: [start]')
    page('projects/'+project+'/start.md',project+' 入门','kind: tutorial')
  }
  page('projects/beta/blog/update.md','版本回顾','category: news')
  page('projects/beta/blog/draft.md','草稿','draft: true')
  const docs = loadContent(root)
  assert.equal(docs.projects.length,2)
  const search = searchIndex(docs)
  for (const query of ['beta 入门','beta入门','入门 beta']) {
    assert.ok(rank(search,query)[0].url.endsWith('/projects/beta/start/'))
  }
  assert.equal(docs.categories.get('news').items.length,2)
  assert.equal(searchIndex(docs).length,6)
  const tutorials = collectionPage(docs,'tutorial')
  assert.ok(tutorials.includes('id="project-filter"'))
  const catalog = projectPage(docs)
  for (const p of docs.projects) {
    assert.ok(homepage(docs).includes(p.path))
    assert.ok(catalog.includes(p.path + 'start/'))
    assert.ok(tutorials.includes('data-project="'+p.project+'"'))
  }
  const scoped = docs.posts.find(p=>p.project==='beta')
  assert.equal(scoped.path,'/blog/update/')
  assert.match(reader(scoped,docs),/class="blog-project" href="\/projects\/beta\/"/)
  page('blog/update.md','同名文章')
  assert.throws(()=>loadContent(root),/页面地址重复/)
})
