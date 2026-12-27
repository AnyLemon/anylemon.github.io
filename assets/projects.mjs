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

export async function fetchProjects(owner, ignored, {request = fetch, headers = {}} = {}) {
  const projects = new Map()
  for (let page = 1; ; page++) {
    const url = `https://api.github.com/users/${encodeURIComponent(owner)}/repos?type=owner&sort=updated&per_page=100&page=${page}`
    const response = await request(url,{headers,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(6500)})
    if (!response.ok) throw new Error('GitHub HTTP ' + response.status)
    const rows = await response.json()
    if (!Array.isArray(rows)) throw new Error('读取项目目录失败')
    for (const repo of publicProjects(rows,owner,ignored)) projects.set(repo.name.toLowerCase(),repo)
    if (rows.length < 100 || !response.headers.get('link')?.includes('rel="next"')) break
  }
  return [...projects.values()]
}

export async function mountProjects(section) {
  const repos = await fetchProjects(section.dataset.owner, JSON.parse(section.dataset.exclude))
  const template = section.querySelector('template')
  const cards = repos.map(repo => {
    const card = template.content.firstElementChild.cloneNode(true)
    card.href = repo.url
    card.querySelector('span').textContent = repo.name
    card.querySelector('p').textContent = repo.description || '在 GitHub 查看项目说明'
    card.querySelector('small').textContent = [repo.language, repo.archived && '已归档'].filter(Boolean).join(' · ')
    return card
  })
  // 等所有分页完整返回再替换，网络异常时保留发布时已经渲染的列表。
  section.querySelector('.repo-grid').replaceChildren(...cards)
  section.hidden = !cards.length
  section.dataset.source = 'live'
}
