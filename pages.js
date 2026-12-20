import { profile, works } from './content.js'

function timeline(entries) {
  return entries.map(({period, title, detail}) => `
    <div class="entry"><dt>${period}</dt><dd><strong>${title}</strong><p>${detail}</p></dd></div>
  `).join('')
}

export function aboutPage(container) {
  container.innerHTML = `
    <section class="inner about">
      <h1 class="display section-title">about me</h1>
      <div class="resume">
        <div class="profile">
          <figure class="profile-art">
            <img src="./portrait.webp" alt="橘红色墨镜与黑白网点拼贴插画">
            <figcaption>${profile.name}</figcaption>
          </figure>
          <div class="bio">
            <h2>${profile.name} <span>${profile.role}</span></h2>
            <p>${profile.bio}</p>
          </div>
        </div>
        <div class="history">
          <h2>Experience ${profile.demo ? '<small>示例简历</small>' : ''}</h2>
          <dl>${timeline(profile.experience)}</dl>
          <h2>Education</h2>
          <dl>${timeline(profile.education)}</dl>
          <h2>Tools</h2>
          <div class="tool-list">${profile.tools.map(tool => '<span>' + tool + '</span>').join('')}</div>
        </div>
      </div>
    </section>`
}

// 作品卡和详情共用原图，Offbeat 以排版和剪影合成平面海报。
function artwork(work) {
  return `<div class="artwork ${work.id}">
    ${work.id === 'offbeat' ? '<div aria-hidden="true" class="poster-type">offbeat<br>offbeat<br>offbeat<br>offbeat</div>' : ''}
    <img src="./${work.image}" alt="${work.alt}" loading="lazy">
  </div>`
}

let selected = 'All'
export function worksPage(container) {
  const categories = ['All', ...new Set(works.map(work => work.category))]
  container.innerHTML = `
    <section class="inner portfolio">
      <div class="works-head">
        <h1 class="display section-title">works</h1>
        <div class="filters" role="group" aria-label="作品分类">
          ${categories.map(tag => `<button data-filter="${tag}" type="button">${tag}</button>`).join('')}
        </div>
      </div>
      <div class="work-grid">
        ${works.map(work => `
          <a class="work" href="#works/${work.id}" data-category="${work.category}">
            ${artwork(work)}
            <div class="work-meta">
              <h2>${work.name}</h2><span>${work.category} &nbsp; / &nbsp; ${work.year}</span>
            </div>
          </a>`).join('')}
      </div>
    </section>`

  const buttons = container.querySelectorAll('[data-filter]')
  const cards = container.querySelectorAll('[data-category]')
  function filter(category) {
    selected = category
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.filter === selected))
    for (const card of cards) card.hidden = selected !== 'All' && card.dataset.category !== selected
  }
  buttons.forEach(button => button.addEventListener('click', () => filter(button.dataset.filter)))
  filter(selected)
}

export function projectPage(container, work) {
  // 翻到分类之外的项目时，返回列表应当仍能找到当前作品。
  if (selected !== 'All' && selected !== work.category) selected = 'All'
  const next = works[(works.indexOf(work) + 1) % works.length]
  container.innerHTML = `
    <article class="inner project">
      <div class="project-nav">
        <a href="#works">Back to works</a>
        <a href="#works/${next.id}">Next project <strong>${next.name}</strong></a>
      </div>
      <div class="project-layout">
        ${artwork(work)}
        <div class="project-copy">
          <p class="project-tag">${work.category} &nbsp; / &nbsp; ${work.year}</p>
          <h1 class="display">${work.name}</h1>
          <h2>${work.title}</h2>
          <p>${work.description}</p>
          <div class="swatches" aria-label="作品配色">
            ${work.palette.map(color => `<span style="--color:${color}" title="${color}"></span>`).join('')}
          </div>
        </div>
      </div>
    </article>`
}

const copyIcon = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
  <rect x="8" y="8" width="13" height="13" rx="2.5"/><path d="M16 5v-.5A1.5 1.5 0 0 0 14.5 3h-10A1.5 1.5 0 0 0 3 4.5v10A1.5 1.5 0 0 0 4.5 16H5"/>
</svg>`

function contactRow(label, value, email = false) {
  return `<div class="contact-row">
    <dt>${label}</dt>
    <dd>
      ${email ? `<a href="mailto:${value}" class="contact-value">${value}</a>` : `<span class="contact-value">${value}</span>`}
      <button type="button" aria-label="复制 ${label}" title="复制 ${label}">${copyIcon}</button>
    </dd>
  </div>`
}

export function contactPage(container) {
  container.innerHTML = `
    <section class="inner contact">
      <div class="hello">
        <h1 class="display section-title">let’s talk</h1>
        <svg class="letter" viewBox="0 0 172 134" fill="none" aria-hidden="true">
          <g stroke="#251e1e" stroke-width="4" stroke-linejoin="round">
            <rect x="9" y="26" width="146" height="98" rx="5" fill="#ff593b"/>
            <path d="M10 121 82 63l72 58"/>
            <path d="M11 27 82 85l71-58" fill="#ff593b"/>
            <path d="M82 96C54 78 60 59 74 62q5 0 8 6c7-11 23-7 20 5q-2 11-20 23Z" fill="#f6f2ec"/>
          </g>
          <path stroke="#f6f2ec" stroke-linecap="round" stroke-width="4" d="M135 12l1-10m10 12 6-10m4 16 12-6"/>
        </svg>
      </div>
      <p class="invitation">项目合作、作品交流，或是分享一张喜欢的唱片，都欢迎联系我。</p>
      <dl class="contacts">
        ${contactRow('Email', profile.email, true)}
        ${profile.wechat ? contactRow('WeChat', profile.wechat) : ''}
      </dl>
      <div class="feedback" role="status">${profile.demo ? '示例联系方式' : ''}</div>
    </section>`
  const feedback = container.querySelector('.feedback')
  const defaultText = feedback.textContent
  let timer
  for (const button of container.querySelectorAll('.contact-row button')) {
    button.addEventListener('click', async () => {
      const value = button.previousElementSibling
      try {
        await navigator.clipboard.writeText(value.textContent)
        feedback.textContent = '已复制 ' + value.textContent
      } catch {
        // 部分浏览器禁用剪贴板，选中文字仍可手动复制。
        const range = document.createRange()
        range.selectNodeContents(value)
        const selection = window.getSelection()
        selection.removeAllRanges()
        selection.addRange(range)
        feedback.textContent = '已选中，请手动复制'
      }
      clearTimeout(timer)
      timer = setTimeout(() => feedback.textContent = defaultText, 2500)
    })
  }
}
