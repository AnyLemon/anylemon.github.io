// GitHub Actions 提供 GITHUB_REPOSITORY。本地通过 PAGES_REPOSITORY 模拟改名后的地址。
export function pagesConfig(repository, customURL) {
  const [owner, repo, ...extra] = repository.split('/')
  if (!/^[\w-]+$/.test(owner) || !repo || !/^[\w.-]+$/.test(repo) || /^\.+$/.test(repo) || extra.length) {
    throw new Error('仓库格式应为 owner/repository')
  }
  const host = owner.toLowerCase() + '.github.io'
  const target = new URL(customURL || 'https://' + host + (repo.toLowerCase() === host ? '' : '/' + repo))
  if (!/^https?:$/.test(target.protocol) || target.search || target.hash || target.username || target.password) {
    throw new Error('SITE_URL 需要有效的站点地址')
  }
  const base = target.pathname.replace(/\/+$/, '')
  return { owner, repo, base, origin:target.origin, url:target.origin + base }
}

export const site = {
  ...pagesConfig(process.env.PAGES_REPOSITORY || process.env.GITHUB_REPOSITORY || 'AnyLemon/lemon-shelf', process.env.SITE_URL),
  title: 'Lemon Shelf',
  subtitle: '柠檬书架 · 项目文档与个人博客',
  description: '柠檬书架汇集开源项目的使用手册、教程、版本记录和分主题的个人博客。',
  intro: '欢迎来到柠檬书架。这里有项目手册、实用教程和日常随笔。',
  // 可填写不希望出现在「更多公开项目」里的仓库名。
  exclude: [],
}
