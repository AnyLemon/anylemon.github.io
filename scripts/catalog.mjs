// 仅在构建机读取公开仓库元数据。凭据只在这个进程中使用。
import { mkdirSync, writeFileSync } from 'node:fs'
import { site } from '../site.mjs'
import { fetchProjects } from '../assets/projects.mjs'

const headers = {'User-Agent':site.owner + '-docs', Accept:'application/vnd.github+json'}
if (process.env.CATALOG_TOKEN) headers.Authorization = 'Bearer ' + process.env.CATALOG_TOKEN
try {
  const entries = await fetchProjects(site.owner, [site.repo, ...site.exclude], {headers})
  mkdirSync('.local',{recursive:true})
  writeFileSync('.local/public-catalog.json', JSON.stringify(entries))
  console.log('已读取公开项目列表，除本站等排除项外共有 ' + entries.length + ' 项。')
} catch (err) {
  console.warn('::warning::本次未能读取公开项目列表，保留静态文档与浏览器实时查询。' + err.message)
}
