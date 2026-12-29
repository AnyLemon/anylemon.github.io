export function restock(usable, minimum, target) {
  if ([usable, minimum, target].some(n => !Number.isInteger(n) || n < 0 || n > 1000000)) return '请填写 0 到 1000000 之间的整数。'
  if (target === 0 || target < minimum) return '常备数量须大于 0 且不低于库存下限。'
  if (usable >= minimum) return '库存达到下限，暂时无需补货。'
  return `${target} − ${usable} = ${target - usable} 盒，建议补 ${target - usable} 盒。`
}
export function initStock(form) {
  const inputs = Array.from(form.querySelectorAll('input'))
  function update() {
    form.querySelector('output').textContent = restock(...inputs.map(input => input.valueAsNumber))
  }
  form.addEventListener('input', update)
  form.addEventListener('reset', () => setTimeout(update,0))
  form.addEventListener('submit', e => e.preventDefault())
  update()
}

export function initWalk(walk, data) {
  const find = selector => walk.querySelector(selector)
  const img = find('[data-shot] img')
  const hot = find('.hot')
  const select = find('select')
  const dialog = find('dialog')
  const big = find('dialog img')
  const next = find('.step-next')
  const back = find('.step-back')
  data.forEach(({title},i) => select.add(new Option((i+1)+' / '+data.length+'　'+title,i)))
  walk.hidden = false
  let step = 0
  function display(i) {
    step = Math.max(0,Math.min(data.length - 1, i))
    const scene = data[step]
    const last = step === data.length-1
    const {x,y,width,height} = scene.box
    find('.walk-frame').style.setProperty('--focus',(y + height/2)/8.44 + '%')
    img.src = 'data:image/png;base64,' + scene.image
    img.alt = scene.title
    select.value = String(step)
    find('.step-number').textContent = `第 ${step+1} / ${data.length} 步`
    find('progress').value = step+1
    find('h3').textContent = scene.title
    find('.walk-text p').textContent = scene.body
    find('.walk-tip').textContent = scene.tip
    find('.walk-text strong').textContent = scene.status
    back.disabled = step === 0
    next.querySelector('span').textContent = last ? '再练一次' : '下一步'
    hot.disabled = last
    hot.setAttribute('aria-label', last ? '恢复演练通过' : '模拟操作，进入下一步')
    Object.assign(hot.style, {
      left:(x-3)/3.9+'%', top:(y-3)/8.44+'%',
      width:(width+6)/3.9+'%',height:(height+6)/8.44+'%',
    })
  }
  select.addEventListener('change', () => display(Number(select.value)))
  back.addEventListener('click', () => display(step-1))
  for (const b of [next,hot]) b.addEventListener('click',() => display((step+1)%data.length))
  for (const b of [find('[data-shot]'),find('.zoom')]) b.addEventListener('click',() => {
    big.src = img.src
    big.alt = img.alt
    dialog.showModal()
    dialog.scrollTop = (data[step].box.y/844)*big.clientHeight - dialog.clientHeight/2
  })
  document.addEventListener('keydown', e => {
    if (document.querySelector('dialog[open]') || e.target.closest('input,select,textarea') || e.altKey || e.metaKey || e.ctrlKey) return
    const {top,bottom} = walk.getBoundingClientRect()
    if (top >= window.innerHeight || bottom < 90) return
    if (['ArrowRight','ArrowLeft'].includes(e.key)) {
      e.preventDefault()
      display(step + (e.key === 'ArrowLeft' ? -1 : 1))
    }
  })
  display(0)
}

// 演示数据与离线图解共用同一份文件，只读取其中的 JSON，不执行下载文件的脚本。
async function start(walk) {
  const file = document.querySelector('a.download')
  try {
    const response = await fetch(file.href)
    if (!response.ok) throw new Error()
    const scenes = JSON.parse((await response.text()).match(/const scenes=(.+)/)[1])
    initWalk(walk, scenes)
  } catch {
    walk.hidden = true
    file.before('在线练习暂时无法加载，请打开离线图解。')
  }
}

if (typeof document !== 'undefined') {
  const form = document.querySelector('.stock')
  if (form) initStock(form)
  const walkthrough = document.querySelector('.walk')
  if (walkthrough) start(walkthrough)
}
