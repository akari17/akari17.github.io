// 同一组眼睛只做一次逆变换。以父节点为基准，避免把瞳孔自身的位移算进去。
export function bindGaze(cats) {
  const faces = Array.from(cats, svg => {
    const groups = new Map()
    for (const el of svg.querySelectorAll('.pupil[data-x][data-y][data-travel]')) {
      if (!(+el.dataset.travel > 0)) continue
      const parent = el.parentElement
      if (!groups.has(parent)) groups.set(parent, [])
      groups.get(parent).push({
        el, x: +el.dataset.x, y: +el.dataset.y, travel: +el.dataset.travel,
        dx: 0, dy: 0, tx: 0, ty: 0,
      })
    }
    return { svg, groups }
  })
  if (!faces.length) return

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  const active = []
  let pointer = null
  let dirty = false
  let frame = 0
  let previousTime = 0
  let resetTimer

  function aim() {
    active.length = 0
    for (const { svg, groups } of faces) {
      const box = svg.getBoundingClientRect()
      if (!box.width || !box.height || box.bottom <= 0 || box.right <= 0 ||
          box.top >= window.innerHeight || box.left >= window.innerWidth) continue
      if (svg.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) === false) continue

      for (const [parent, eyes] of groups) {
        const matrix = pointer && parent.getScreenCTM()
        if (matrix && matrix.a * matrix.d === matrix.b * matrix.c) continue
        const point = matrix && pointer.matrixTransform(matrix.inverse())
        for (const eye of eyes) {
          const dx = point ? point.x - eye.x : 0
          const dy = point ? point.y - eye.y : 0
          // 以活动半径为尺度，在不同大小的画布上都能近处缓动、远处限幅。
          const scale = eye.travel / Math.hypot(6.8 * eye.travel, dx, dy)
          eye.tx = dx * scale
          eye.ty = dy * scale
          active.push(eye)
        }
      }
    }
  }

  function animate(time) {
    // 一帧只读一次布局，后续缓动帧复用目标位置。
    if (dirty) {
      aim()
      dirty = false
    }
    const elapsed = previousTime ? Math.min(time - previousTime, 80) : 16
    const ease = reducedMotion.matches ? 1 : 1 - Math.exp(-elapsed / 52)
    let moving = false
    for (const eye of active) {
      if (eye.dx === eye.tx && eye.dy === eye.ty) continue
      eye.dx += (eye.tx - eye.dx) * ease
      eye.dy += (eye.ty - eye.dy) * ease
      if (Math.hypot(eye.tx - eye.dx, eye.ty - eye.dy) <= eye.travel * .002) {
        eye.dx = eye.tx
        eye.dy = eye.ty
      } else moving = true
      eye.el.setAttribute('transform', `translate(${eye.dx.toFixed(3)} ${eye.dy.toFixed(3)})`)
    }
    previousTime = moving ? time : 0
    frame = moving ? requestAnimationFrame(animate) : 0
  }

  function refresh() {
    dirty = true
    frame ||= requestAnimationFrame(animate)
  }
  function follow(event) {
    if (!event.isPrimary) return
    clearTimeout(resetTimer)
    pointer = new DOMPoint(event.clientX, event.clientY)
    refresh()
  }
  function reset() {
    clearTimeout(resetTimer)
    pointer = null
    refresh()
  }

  window.addEventListener('pointermove', follow, { passive: true })
  window.addEventListener('pointerdown', follow, { passive: true })
  window.addEventListener('pointerup', event => {
    if (event.isPrimary && event.pointerType === 'touch') resetTimer = setTimeout(reset, 950)
  })
  document.documentElement.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'touch') reset()
  })
  window.addEventListener('pointercancel', reset)
  window.addEventListener('blur', reset)

  // 切换页面只刷新几何位置，保留鼠标位置，等路由更新 DOM 后再测量。
  window.addEventListener('hashchange', refresh)
  window.addEventListener('resize', refresh)
  window.addEventListener('scroll', refresh, { passive: true })
  const sizes = new ResizeObserver(refresh)
  for (const { svg } of faces) sizes.observe(svg)
}

import { bindSound } from './sound.js'
import { profile, works } from './content.js'
import { aboutPage, contactPage, worksPage, projectPage } from './pages.js'

const cat = document.querySelector('.cat')
const poses = {
  home: '坐着的黑猫', about: '托腮思考的黑猫',
  works: '在电脑前工作的黑猫', contact: '打电话的黑猫',
}
// 首页的全身坐姿与内页的半身像共用导航中的插画。
function setPose(route) {
  cat.setAttribute('viewBox', route === 'home' ? '0 0 320 272' : '30 0 260 204')
  cat.setAttribute('aria-label', poses[route] + '，眼睛跟随指针')
}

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
  setPose(route)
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
bindGaze([cat])
bindSound(document.querySelector('.sound'))
document.querySelector('.skip-link').addEventListener('click', event => {
  event.preventDefault()
  main.focus()
})
window.addEventListener('hashchange', () => render())
render(false)
