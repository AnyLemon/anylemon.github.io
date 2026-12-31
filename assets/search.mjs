const normalize = text => (text || '').normalize('NFKC').toLowerCase().trim()
const compact = text => normalize(text).replace(/\s/g, '')
const sliceAround = (str, term) => {
  const offset = Math.max(0, normalize(str).indexOf(term) - 24)
  return (offset ? '…' : '') + str.slice(offset,offset+92) + (str.length > offset+92 ? '…' : '')
}

export function rank(pages, query) {
  const words = [...new Set(normalize(query).split(/\s+/).filter(Boolean))].slice(0,8)
  if (!words.length) return pages.slice(0,5).map(p => ({...p, snippet:p.description}))
  const full = compact(query)
  const hits = []
  for (const page of pages) {
    // 同时输入项目名和功能名时，让功能名决定章节排序。中文连写也能命中。
    const project = compact(page.project)
    const joined = project && words.length === 1 && full.startsWith(project) && full.length > project.length
    const scoped = joined || (words.length > 1 && words.includes(project))
    const terms = joined ? [full.slice(project.length)] : scoped ? words.filter(w=>w!==project) : words
    const title = compact(page.title)
    const keys = compact(page.keywords)
    const global = compact([title, keys, page.project, page.kind, page.description].join(' '))
    const sections = page.parts.map(part => ({
      ...part, matchTitle:compact(part.title), matchBody:compact(part.body),
    }))
    const all = global + sections.map(p => p.matchTitle + p.matchBody).join('')
    if (!terms.every(term => all.includes(term))) continue
    const direct = page.priority.some(v => compact(v) === full)
    let score = (direct ? 200 : 0) + (scoped ? 70 : 0)
    for (const term of terms) {
      score += title === term ? 120 : title.includes(term) ? 55 : keys.includes(term) ? 21 : global.includes(term) ? 12 : 0
    }
    let best
    let bestScore = 0
    for (const part of sections) {
      const points = terms.reduce((s,t) => s + (part.matchTitle.includes(t) ? 24 : part.matchBody.includes(t) ? 8 : 0),0)
      if (points > bestScore) { best = part; bestScore = points }
    }
    if (direct || title.includes(full) || terms.every(t => title.includes(t))) best = null
    const preview = best?.body || page.description
    const key = terms.find(t => normalize(preview).includes(t)) || terms[0]
    hits.push({...page, score:score + bestScore, section:best?.title,
      url:page.url + (best?.id ? '#' + encodeURIComponent(best.id) : ''), snippet:sliceAround(preview, key)})
  }
  return hits.sort((a,b) => b.score - a.score)
}

function highlight(el, text, query) {
  const terms = normalize(query).split(/\s+/).filter(Boolean).slice(0,8)
  if (!terms.length) { el.textContent = text; return }
  const safe = terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const pattern = new RegExp('(' + safe.join('|') + ')', 'ig')
  text.split(pattern).forEach((chunk,i) => {
    if (!(i%2)) el.append(chunk)
    else {
      const mark = document.createElement('mark')
      mark.textContent = chunk
      el.append(mark)
    }
  })
}

export function initSearch(dialog) {
  const input = dialog.querySelector('input')
  const results = dialog.querySelector('#hits')
  const caption = dialog.querySelector('.search-caption')
  let index, cursor = -1, loading
  let opener
  function select(n, scroll = true) {
    const items = results.children
    if (!items.length) { input.removeAttribute('aria-activedescendant'); return }
    items[cursor]?.setAttribute('aria-selected','false')
    cursor = (n + items.length) % items.length
    const item = items[cursor]
    item.setAttribute('aria-selected','true')
    input.setAttribute('aria-activedescendant', item.id)
    if (scroll) item.scrollIntoView({block:'nearest'})
  }
  function render() {
    if (!index) return
    const q = input.value.trim()
    const rows = rank(index,q)
    results.replaceChildren()
    caption.textContent = q ? (rows.length ? `找到 ${rows.length} 篇内容` : '没找到相关内容，试试其他关键词。') : '推荐阅读'
    for (const [i, row] of rows.entries()) {
      const item = document.createElement('a')
      item.href = row.url
      item.id = 'hit-' + i
      item.tabIndex = -1
      item.setAttribute('role','option')
      item.setAttribute('aria-selected','false')
      const type = document.createElement('span')
      type.textContent = row.kind
      const group = document.createElement('div')
      const title = document.createElement('strong')
      highlight(title, row.title + (row.section ? ' › ' + row.section : ''), q)
      const text = document.createElement('p')
      highlight(text, [row.project, row.category, row.snippet].filter(Boolean).join(' · '), q)
      group.append(title, text)
      item.append(type, group)
      item.addEventListener('pointermove',() => { if (cursor !== i) select(i, false) })
      item.addEventListener('click', () => dialog.close())
      results.append(item)
    }
    results.scrollTop = 0
    select(0,false)
  }
  async function open(button) {
    if (dialog.open) { input.select(); return }
    opener = button || document.activeElement
    input.value = ''
    dialog.showModal()
    input.focus()
    if (!index) {
      caption.textContent = '正在加载索引…'
      try {
        loading ||= fetch(new URL('../search.json', import.meta.url)).then(r => { if (!r.ok) throw new Error(); return r.json() })
        index = await loading
      } catch {
        loading = null
        caption.textContent = '暂时无法读取索引，请稍后重新打开搜索。'
        return
      }
    }
    render()
  }
  dialog.addEventListener('close',() => opener?.focus({preventScroll:true}))
  for (const b of document.querySelectorAll('[data-search]')) b.addEventListener('click',() => open(b))
  if (/Mac|iPhone|iPad/.test(navigator.platform)) document.querySelector('[data-key]').textContent = '⌘ K'
  input.addEventListener('input',render)
  input.addEventListener('keydown', e => {
    if (e.isComposing) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      select(cursor + (e.key === 'ArrowDown' ? 1 : -1))
    }
    if (e.key === 'Enter') {
      e.preventDefault()
      results.children[cursor]?.click()
    }
  })
  document.addEventListener('keydown', e => {
    if (e.isComposing || e.altKey || document.querySelector('dialog[open]:not(#search)')) return
    const shortcut = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k'
    const slash = e.key === '/' && !e.target.closest('input, textarea, select, [contenteditable]')
    if (shortcut || slash) {e.preventDefault(); open()}
  })
}
