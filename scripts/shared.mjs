import { readFileSync } from 'node:fs'
import { site } from '../site.mjs'

export const esc = value => String(value).replace(/[&<>"']/g, s => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[s])
export const json = value => JSON.stringify(value).replace(/</g, '\\u003c')
export const profile = 'https://github.com/' + site.owner
export const url = path => site.url + path
export const slugPattern = /^[a-z0-9][a-z0-9_-]*$/
export const time = date => `<time datetime="${date}">${date.replaceAll('-', '.')}</time>`
export const minutes = page => `约 ${page.minutes} 分钟`
export const iconTypes = {
  guide: 'book-open', tutorial: 'mouse-pointer-click', note: 'pen-line', release: 'history',
}
export const kindNames = {guide: '文档', tutorial: '教程', note: '博客', release: '更新'}

const icons = new Map()
export function icon(name, size = 20) {
  if (!slugPattern.test(name)) throw new Error('无效图标 ' + name)
  if (!icons.has(name)) {
    const raw = readFileSync('node_modules/lucide-static/icons/' + name + '.svg', 'utf8')
    icons.set(name, raw.slice(raw.indexOf('<svg')).trim()
      .replace(/width="24"\s+height="24"/, '')
      .replace(/\s+/g, ' '))
  }
  return icons.get(name).replace('<svg', `<svg width="${size}" height="${size}" aria-hidden="true"`)
}

export const github = `<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 .7C5.64.7.5 5.86.5 12.23c0 5.09 3.3 9.4 7.86 10.93.58.1.79-.25.79-.56l-.02-2.14c-3.2.69-3.88-1.36-3.88-1.36-.52-1.34-1.28-1.69-1.28-1.69-1.04-.72.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.77 2.69 1.26 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.7 0-1.26.44-2.29 1.18-3.09-.12-.29-.51-1.46.12-3.05 0 0 .96-.31 3.16 1.18a10.89 10.89 0 0 1 5.75 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.59.24 2.76.12 3.05.74.8 1.18 1.83 1.18 3.09 0 4.43-2.7 5.4-5.26 5.69.42.36.78 1.06.78 2.14l-.01 3.15c0 .31.21.67.79.56a11.53 11.53 0 0 0 7.87-10.93C23.5 5.86 18.35.7 12 .7Z"/></svg>`

export function artwork(project) {
  return project.art
    ? `<img src="${esc(project.art)}" width="180" height="180" alt="">`
    : `<div class="project-default">${icon(project.icon, 62)}</div>`
}
