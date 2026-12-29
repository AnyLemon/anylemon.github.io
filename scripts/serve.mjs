import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { watch } from 'node:fs'
import { extname, join, resolve, sep } from 'node:path'
import { build } from './build.mjs'
import { site } from '../site.mjs'

const dev = !process.argv.includes('--preview')
if (dev) build()
const root = resolve('dist')
const types = {
  '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.mjs':'text/javascript; charset=utf-8',
  '.json':'application/json; charset=utf-8', '.xml':'application/xml; charset=utf-8',
  '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.webp':'image/webp',
  '.txt':'text/plain; charset=utf-8', '.woff2':'font/woff2',
}
createServer(async (req,res) => {
  try {
    const url = new URL(req.url, 'http://127.0.0.1')
    if (site.base && (url.pathname === '/' || url.pathname === site.base)) {
      res.writeHead(302, {Location: site.base + '/' + url.search})
      return res.end()
    }
    if (!url.pathname.startsWith(site.base + '/')) throw new Error('地址超出了站点路径')
    const path = decodeURIComponent(url.pathname.slice(site.base.length))
    let file = resolve(root, '.' + path)
    if (file !== root && !file.startsWith(root + sep)) throw new Error('无效路径')
    if ((await stat(file)).isDirectory()) {
      if (!path.endsWith('/')) {
        res.writeHead(308, {'Location':url.pathname.replace(/^\/+/, '/') + '/' + url.search})
        res.end()
        return
      }
      file = join(file,'index.html')
    }
    const body = await readFile(file)
    res.writeHead(200,{'Content-Type':types[extname(file)] || 'application/octet-stream', 'Cache-Control':'no-store'})
    res.end(body)
  } catch {
    res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'})
    res.end(await readFile(join(root,'404.html')).catch(() => '请先运行 npm run build'))
  }
}).listen(Number(process.env.PORT || 4321),'127.0.0.1',function () {
  console.log('本地预览 http://127.0.0.1:' + this.address().port + site.base + '/')
})
if (dev) {
  let timeout
  for (const dir of ['content','public','assets']) {
    watch(dir, { recursive:true }, () => {
      clearTimeout(timeout)
      timeout=setTimeout(() => { try { build() } catch(e) { console.error(e.message) } },180)
    })
  }
}
