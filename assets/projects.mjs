// 页面只使用 GitHub 的公开仓库列表。所有外部文本都使用 textContent。
export function publicProjects(rows, owner, ignored) {
  const exclude = new Set(ignored.map(name => name.toLowerCase()))
  return rows.filter(r => r && r.private === false && !r.fork && !r.disabled &&
    r.owner?.login?.toLowerCase() === owner.toLowerCase() &&
    typeof r.name === 'string' && /^[a-zA-Z0-9_.-]+$/.test(r.name) &&
    !['.', '..'].includes(r.name) && !exclude.has(r.name.toLowerCase()))
    .map(r => ({
      name: r.name, description:r.description || '', language:r.language || '',
      url: 'https://github.com/' + owner + '/' + r.name, archived:!!r.archived,
    }))
}

export async function mountProjects(section) {
  const owner = section.dataset.owner
  const hidden = JSON.parse(section.dataset.exclude)
  const grid = section.querySelector('.repo-grid')
  const template = section.querySelector('template')
  const seen = new Set()
  for (let page = 1; ; page++) {
    const url = `https://api.github.com/users/${encodeURIComponent(owner)}/repos?type=owner&sort=updated&per_page=100&page=${page}`
    const response = await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(6000)})
    if (!response.ok) break
    const rows = await response.json()
    if (!Array.isArray(rows)) break
    for (const repo of publicProjects(rows,owner,hidden)) {
      if (seen.has(repo.name)) continue
      seen.add(repo.name)
      const card = template.content.firstElementChild.cloneNode(true)
      card.href = repo.url
      card.querySelector('span').textContent = repo.name
      card.querySelector('p').textContent = repo.description || '在 GitHub 查看项目说明'
      card.querySelector('small').textContent = [repo.language, repo.archived && '已归档'].filter(Boolean).join(' · ')
      grid.append(card)
      section.hidden = false
    }
    if (rows.length < 100 || !response.headers.get('link')?.includes('rel="next"')) break
  }
}
