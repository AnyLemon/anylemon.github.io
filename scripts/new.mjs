import { mkdirSync, existsSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { stringify } from 'yaml'
import { slugPattern } from './shared.mjs'

const [kind, name, title, summary] = process.argv.slice(2)
const cfg = {
  project: { folder:'projects', icon:'folder' },
  guide: { folder:'projects', icon:'book-open' },
  tutorial: { folder:'projects', icon:'rocket' },
  release: { folder:'projects', icon:'history' },
  blog: { folder:'blog', icon:'pen-line' },
}

function usage(reason) {
  console.error(reason + '\n' + [
    'npm run new -- project my-app "项目名" "用一句话介绍用途"',
    'npm run new -- guide my-app/features "功能介绍"',
    'npm run new -- tutorial my-app/start "第一次使用"',
    'npm run new -- release my-app/v1-1 "新版本说明"',
    'npm run new -- blog tools/my-note "文章标题" "文章简介"',
  ].join('\n'))
  process.exit(1)
}

if (!Object.hasOwn(cfg,kind) || !name || !title?.trim()) usage('需要内容类型、路径和标题')
const entry = cfg[kind]
const project = kind === 'project'
const nested = !['project','blog'].includes(kind)
const parts = name.split('/')
const blog = kind === 'blog'
const category = blog && parts.length === 2 ? parts[0] : 'notes'
const validLength = blog ? parts.length <= 2 : parts.length === (nested ? 2 : 1)
if (!validLength || parts.some(p => !slugPattern.test(p) || p === 'index') || (blog && parts.at(-1)==='category')) {
  usage('路径只用小写英文、数字、连字符或下划线，index 与博客中的 category 为保留文件名')
}
if (nested && !existsSync('content/projects/' + parts[0] + '/index.md')) usage('请先创建所属项目')

const file = 'content/' + entry.folder + '/' + (blog ? parts.at(-1) : name) + (project ? '/index' : '') + '.md'
if (existsSync(file)) usage('已有同名文件，不会覆盖')
const meta = {
  title, description:summary || '填写简短摘要',
  date:new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Shanghai'}),
  ...(nested && { kind, group:'使用文档', order:50 }),
  ...(project && { label:'项目概览', order:0, group:'开始使用' }),
  ...(kind === 'tutorial' && { tag:'新手入门' }),
  ...(blog && { category }),
  icon:entry.icon,
  draft:true,
}
mkdirSync(dirname(file),{recursive:true})
writeFileSync(file,'---\n'+stringify(meta)+'---\n\n## '+(project?'项目简介':'从这里开始')+'\n\n', { flag:'wx' })
console.log('已创建 ' + file + '。写完后移除 draft: true，再运行 npm run check。公开仓库中的草稿文件也可被直接阅读。')
