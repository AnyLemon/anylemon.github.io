import { initSearch } from './search.mjs'

const $ = s => document.querySelector(s)
const $$ = s => Array.from(document.querySelectorAll(s))
const root = document.documentElement
const theme = $('.theme')
function setTheme(mode) {
  root.dataset.theme = mode
  const label = mode === 'dark' ? '切换到浅色模式' : '切换到深色模式'
  theme.title = label
  theme.setAttribute('aria-label',label)
  $('meta[name="theme-color"]').content = mode === 'dark' ? '#1d201e' : '#fcfbf6'
}
setTheme(root.dataset.theme || 'light')
theme.addEventListener('click', () => {
  setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark')
  try { localStorage.setItem('theme',root.dataset.theme) } catch {}
})

const toggles = $$('button[aria-controls][aria-expanded]')
function panels(current = null) {
  for (const btn of toggles) {
    const active = current === btn && btn.getAttribute('aria-expanded') !== 'true'
    const panel = document.getElementById(btn.getAttribute('aria-controls'))
    btn.setAttribute('aria-expanded', String(active))
    if (btn.classList.contains('nav-toggle')) btn.setAttribute('aria-label',active ? '关闭导航' : '打开导航')
    panel.classList.toggle('opened',active)
    if (active) panel.querySelector('[aria-current="page"]')?.scrollIntoView({block:'nearest'})
  }
}
document.addEventListener('click',e => {
  const btn = e.target.closest('button[aria-controls][aria-expanded]')
  if (btn || !e.target.closest('.opened') || e.target.closest('a')) panels(btn)
})
document.addEventListener('keydown',e => {
  if (e.key === 'Escape') {
    const active = toggles.find(b => b.getAttribute('aria-expanded') === 'true')
    if (active) { panels(); active.focus() }
  }
})
for (const dialog of $$('dialog')) {
  dialog.querySelector('[data-close]')?.addEventListener('click', () => dialog.close())
  dialog.addEventListener('click',e => {
    if (e.target !== dialog) return
    const box = dialog.getBoundingClientRect()
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close()
  })
}
initSearch($('#search'))

let noticeTimer
function notify(message) {
  const toast = $('.toast')
  clearTimeout(noticeTimer)
  toast.textContent = message
  toast.classList.add('visible')
  noticeTimer = setTimeout(() => toast.classList.remove('visible'),2300)
}
async function copy(text, message) {
  try {
    await navigator.clipboard.writeText(text)
    notify(message)
    return true
  } catch {
    window.prompt('请选择并复制以下内容',text)
    return false
  }
}
$('.share')?.addEventListener('click', () => copy(location.origin + location.pathname, '文章链接已复制'))
$('.print')?.addEventListener('click',() => window.print())
for (const b of $$('.copy-code')) {
  b.addEventListener('click',async () => {
    const ok = await copy(b.closest('.snippet').querySelector('code').textContent,'代码已复制')
    if (ok) {
      b.querySelector('span').textContent = '已复制'
      setTimeout(() => b.querySelector('span').textContent = '复制',1800)
    }
  })
}
const filters = $$('[data-filter]')
function filter(tag) {
  for (const b of filters) b.setAttribute('aria-pressed',String(b.dataset.filter === tag))
  for (const row of $$('[data-tag]')) row.hidden = !!tag && row.dataset.tag !== tag
}
if (filters.length) {
  const getTag = () => {
    const tag = new URL(location.href).searchParams.get('tag')
    filter(filters.some(b => b.dataset.filter === tag) ? tag : '')
  }
  getTag()
  window.addEventListener('popstate',getTag)
  filters.forEach(btn => btn.addEventListener('click',() => {
    const tag = btn.dataset.filter
    const url = new URL(window.location.href)
    if (tag) url.searchParams.set('tag',tag)
    else url.searchParams.delete('tag')
    if (url.href !== location.href) history.pushState(null,'',url)
    filter(tag)
  }))
}
if ($('.reader')) {
  const main = $('.reader')
  const toc = $$('.toc nav > a')
  const headings = $$('.prose h2')
  const bar = $('.reading-progress')
  let ticking = false
  const scroll = () => {
    ticking = false
    const full = Math.max(1, main.offsetTop + main.offsetHeight - innerHeight)
    const ratio = Math.min(1,Math.max(0,scrollY/full))
    bar.style.transform = 'scaleX(' + ratio + ')'
    let idx = headings.findLastIndex(h => h.getBoundingClientRect().top <= 158)
    if (ratio === 1) idx = headings.length-1
    toc.forEach((link,i) => {
      if (i === Math.max(0,idx)) link.setAttribute('aria-current','location')
      else link.removeAttribute('aria-current')
    })
  }
  scroll()
  function schedule() {
    if (!ticking) { ticking = true; requestAnimationFrame(scroll) }
  }
  addEventListener('scroll',schedule,{passive:true})
  addEventListener('resize',schedule)
  new ResizeObserver(schedule).observe(main)
}
const repos = $('.repo-section')
if (repos) import('./projects.mjs').then(m => m.mountProjects(repos)).catch(() => {
  // 接口暂时不可用时保留静态文档和指向 GitHub 仓库列表的入口。
})
if ($('.walk') || $('.stock')) import('./workshop.mjs').then(m => {
  if ($('.walk')) m.initWalk($('.walk'))
  if ($('.stock')) m.initStock($('.stock'))
})
