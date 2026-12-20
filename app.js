// 将屏幕坐标转成 SVG 坐标。指针只有方向和距离会影响瞳孔，不会带动整张脸。
export function bindGaze(cat) {
  const pupils = Array.from(cat.querySelectorAll('.pupil'), el => ({
    el, x: Number(el.dataset.x), y: Number(el.dataset.y), travel: Number(el.dataset.travel),
    dx: 0, dy: 0, tx: 0, ty: 0,
  }))
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  const cover = cat.closest('.cover')
  let frame = 0
  let previousTime = 0
  let resetTimer

  function animate(time) {
    const elapsed = previousTime ? Math.min(time - previousTime, 80) : 16
    const ease = reducedMotion.matches ? 1 : 1 - Math.exp(-elapsed / 52)
    let moving = false
    for (const eye of pupils) {
      eye.dx += (eye.tx - eye.dx) * ease
      eye.dy += (eye.ty - eye.dy) * ease
      if (Math.hypot(eye.tx - eye.dx, eye.ty - eye.dy) < .1) {
        eye.dx = eye.tx
        eye.dy = eye.ty
      } else moving = true
      eye.el.setAttribute('transform', `translate(${eye.dx.toFixed(2)} ${eye.dy.toFixed(2)})`)
    }
    // 到达目标后停止绘制，静止时不需要持续运行动画。
    previousTime = moving ? time : 0
    frame = moving ? requestAnimationFrame(animate) : 0
  }

  function look(event) {
    clearTimeout(resetTimer)
    const matrix = event && !cover.hidden && cat.getScreenCTM()
    const point = matrix && new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
    for (const eye of pupils) {
      const dx = point ? point.x - eye.x : 0
      const dy = point ? point.y - eye.y : 0
      // 近处放缓，远处平滑趋近眼白的安全边界。
      const scale = eye.travel / Math.hypot(320, dx, dy)
      eye.tx = dx * scale
      eye.ty = dy * scale
    }
    frame ||= requestAnimationFrame(animate)
  }
  const follow = event => { if (event.isPrimary && !cover.hidden) look(event) }
  const reset = () => look(null)
  window.addEventListener('pointermove', follow, { passive: true })
  window.addEventListener('pointerdown', follow, { passive: true })
  window.addEventListener('pointerup', event => {
    if (event.pointerType === 'touch') resetTimer = setTimeout(reset, 950)
  })
  document.documentElement.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'touch') reset()
  })
  window.addEventListener('pointercancel', reset)
  window.addEventListener('blur', reset)
  window.addEventListener('hashchange', reset)
  window.addEventListener('resize', reset)
}

import { bindSound } from './sound.js'
import { profile, works } from './content.js'
import { aboutPage, contactPage, worksPage, projectPage } from './pages.js'

const main = document.querySelector('main')
const cover = document.querySelector('.cover')
const page = document.querySelector('#page')
const links = document.querySelectorAll('.site-nav a')
const clock = document.querySelector('[data-clock]')
const localTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: profile.zone, hour: '2-digit', minute: '2-digit', second: '2-digit',
})

function updateClock() {
  const now = new Date()
  clock.dateTime = now.toISOString()
  clock.textContent = localTime.format(now)
}

function setupCover() {
  // 交替使用内外半径，绘制复古印章的锯齿刀线。
  const teeth = 24
  const points = Array.from({length: teeth * 2}, (_, i) => {
    const angle = Math.PI * i / teeth
    const radius = i % 2 ? 92 : 100
    return [100 + radius * Math.sin(angle), 100 - radius * Math.cos(angle)].join(',')
  })
  document.querySelector('.sticker-shape').setAttribute('d', 'M' + points.join('L') + 'Z')
  document.querySelectorAll('[data-name]').forEach(el => el.textContent = profile.name)
  document.querySelector('.logotype').ariaLabel = profile.name + ' 首页'
  document.querySelectorAll('.sticker textPath')
    .forEach((node, i) => node.textContent = (i ? profile.city : profile.role).toUpperCase())
  document.querySelector('.sticker').ariaLabel = 'About me · ' + profile.role
  document.querySelector('[data-city]').textContent = profile.city + ', ' + profile.country
  document.querySelector('[data-year]').textContent = new Date().getFullYear()
  updateClock()
  setInterval(updateClock, 1000)
}

// 哈希地址兼容静态托管，切换页面时保留播放器状态。
const pages = { about: aboutPage, works: worksPage, contact: contactPage }
const titles = { home: 'Portfolio', about: 'About me', works: 'Works', contact: 'Contact me' }
let previousProject
function render(focus = true) {
  const [key, id] = location.hash.slice(1).split('/')
  const route = Object.hasOwn(pages, key) ? key : 'home'
  const project = route === 'works' && works.find(work => work.id === id)
  document.body.dataset.route = route
  document.title = (project?.name || titles[route]) + ' — ' + profile.name
  for (const link of links) {
    if (link.hash === '#' + route) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  }
  cover.hidden = route !== 'home'
  page.hidden = !cover.hidden
  page.replaceChildren()
  if (project) projectPage(page, project)
  else if (cover.hidden) pages[route](page)

  window.scrollTo(0, 0)
  if (focus) main.focus({preventScroll: true})
  if (route === 'works' && previousProject && !project) {
    const origin = page.querySelector('[href="#works/' + previousProject + '"]')
    if (origin && !origin.hidden) {
      origin.focus({preventScroll: true})
      origin.scrollIntoView({ block: 'nearest' })
    }
  }
  previousProject = project?.id
}
setupCover()
bindGaze(document.querySelector('.cat'))
bindSound(document.querySelector('.sound'))
document.querySelector('.skip-link').addEventListener('click', event => {
  event.preventDefault()
  main.focus()
})
window.addEventListener('hashchange', () => render())
render(false)
