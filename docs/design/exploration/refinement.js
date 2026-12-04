import { VERTEX_SRC, FRAGMENT_SRC } from './original-shaders.js'
const query = new URLSearchParams(location.search)
const scene = ['home', 'case', 'contact'].includes(query.get('scene')) ? query.get('scene') : 'home'
const pl = query.get('lang') === 'pl'
const dark = query.get('theme') === 'dark'
const motion = query.get('motion') !== 'off'
document.documentElement.lang = pl ? 'pl' : 'en'
document.documentElement.classList.toggle('dark', dark)
document.body.dataset.scene = scene
const t = pl
  ? {
      work: 'Realizacje',
      about: 'O mnie',
      contact: 'Kontakt',
      more: 'Więcej',
      tagline: 'Projektuję i tworzę strony, które oddają charakter Twojej marki.',
      explore: 'Zobacz moje realizacje',
      selected: 'Wybrane realizacje',
      project: 'Cyfrowy początek górskiej przygody.',
      projectInfo: 'Strona prezentująca prywatne wycieczki i doświadczenia w Tatrach.',
      open: 'Odkryj projekt',
      contactLine: 'Porozmawiajmy o Twoim projekcie.',
      role: 'Projektowanie / Development',
      back: 'Wszystkie realizacje',
      context: 'Kontekst',
      caseTitle: 'Zaproszenie do odkrywania.',
      caseText: 'Prywatne wycieczki, górskie krajobrazy i oferta zebrana w jednym miejscu.',
      detailTitle: 'Przestrzeń dla doświadczeń.',
      detailText:
        'Gotowy interfejs łączy opis oferty z wyrazistym obrazem miejsca. Poniżej wybrane widoki strony.',
      name: 'Imię',
      email: 'Adres e-mail',
      message: 'Co chcesz stworzyć?',
      budget: 'Budżet (opcjonalnie)',
      timing: 'Termin (opcjonalnie)',
      submit: 'Zacznijmy rozmowę',
      direct: 'Lub napisz bezpośrednio',
      contactText:
        'Nowa strona, współpraca z agencją lub projekt wymagający wsparcia frontendowego. Opowiedz, co planujesz.',
      contactTitle: 'Zbudujmy coś dobrego.',
      demo: 'Podgląd projektu — nic nie zostało wysłane.',
      close: 'Zamknij',
      planning:
        'Ta część jest opisana w mapie treści. Ten podgląd obejmuje stronę główną, Zakofy i kontakt.',
      docs: 'Otwórz mapę treści',
      services: 'Usługi',
      lab: 'Lab',
      footer: 'Zakopane, Polska / Współpraca bez granic',
      skip: 'Przejdź do treści',
    }
  : {
      work: 'Work',
      about: 'About',
      contact: 'Contact',
      more: 'More',
      tagline: 'I design and build websites that bring your brand’s character to life.',
      explore: 'Explore my work',
      selected: 'Selected work',
      project: 'A digital beginning to a mountain experience.',
      projectInfo: 'A website presenting private tours and experiences in the Tatras.',
      open: 'Explore project',
      contactLine: 'Let’s talk about your project.',
      role: 'Design / Development',
      back: 'All work',
      context: 'Context',
      caseTitle: 'An invitation to explore.',
      caseText: 'Private tours, mountain landscapes and an offer brought together in one place.',
      detailTitle: 'Space for the experience.',
      detailText:
        'The finished interface brings the offer together with a sense of place. A selection of website views follows.',
      name: 'Name',
      email: 'Email address',
      message: 'What would you like to create?',
      budget: 'Budget (optional)',
      timing: 'Timing (optional)',
      submit: 'Start a conversation',
      direct: 'Or write directly',
      contactText:
        'A new website, an agency collaboration or a project that needs frontend expertise. Tell me what you have in mind.',
      contactTitle: 'Let’s build something good.',
      demo: 'Design preview — nothing was sent.',
      close: 'Close',
      planning:
        'This destination is outlined in the content map. This preview covers Home, Zakofy and Contact.',
      docs: 'Open content map',
      services: 'Services',
      lab: 'Lab',
      footer: 'Zakopane, Poland / Working internationally',
      skip: 'Skip to content',
    }
function url(next) {
  const params = new URLSearchParams(query)
  params.delete('direction')
  params.set('scene', next)
  return `scene.html?${params}`
}
const arrow = '<span aria-hidden="true">↗</span>'
const image = (name, alt, priority = false) =>
  `<img src="../../../public/images/projects/gallery/${name}.webp" alt="${alt}" ${priority ? 'fetchpriority="high"' : 'loading="lazy"'}>`
const header = `<header class="site-header"><a class="brand" href="${url('home')}"><span class="status-dot"></span>SK<span class="brand-extra"> / Sebastian Kolbusz</span></a><nav aria-label="${pl ? 'Nawigacja główna' : 'Primary navigation'}"><a href="${url('home')}#work">${t.work}</a><button data-info="about">${t.about}</button><a href="${url('contact')}" ${scene === 'contact' ? 'aria-current="page"' : ''}>${t.contact}</a></nav><button class="more" data-info="more" aria-label="${t.more}">+</button></header>`
const work = `<section class="work-section" id="work"><div class="section-heading"><p class="mono"><span class="status-dot"></span>01 / ${t.selected}</p><span class="mono year">2026</span></div><a class="project-link" href="${url('case')}"><div class="project-copy"><p class="mono project-type">Website / Tourism</p><h2>Zakofy</h2><p class="project-summary">${t.project}</p><span class="text-action">${t.open} ${arrow}</span></div><figure class="project-media">${image('zakofy-hero', pl ? 'Strona Zakofy — oferta wycieczek w Tatrach' : 'Zakofy website — private tours in the Tatras', true)}<figcaption><span>Next.js / Payload CMS</span><span>01 — 03</span></figcaption></figure></a></section>`
const end = `<section class="ending"><span class="mono">${t.contact}</span><a href="${url('contact')}">${t.contactLine}${arrow}</a></section>`
const home = `<main id="main"><section class="hero"><canvas id="puddle" aria-hidden="true"></canvas><div class="hero-content"><h1>Sebastian<br class="name-break"> Kolbusz<span class="caret" aria-hidden="true"></span></h1><h2 class="mono">Web Architect</h2><p class="tagline">${t.tagline}</p><a class="hero-cta mono" href="#work">${t.explore}<span aria-hidden="true">↓</span></a></div><div class="hero-foot mono"><span>Design / Engineering</span><span>Independent — PL / EN</span></div></section>${work}${end}</main>`
const casePage = `<main id="main"><section class="case-heading"><a class="mono back" href="${url('home')}#work">← ${t.back}</a><div class="case-top"><div><p class="mono"><span class="status-dot"></span>Zakofy / 2026</p><h1>${t.caseTitle}</h1></div><div class="case-summary"><p>${t.caseText}</p><p class="mono stack">Next.js / Payload CMS<br>Website / Tourism</p></div></div></section><figure class="case-image">${image('zakofy-hero', pl ? 'Strona główna Zakofy' : 'Zakofy homepage', true)}<figcaption class="mono"><span>Zakofy.com</span><span>01 / Overview</span></figcaption></figure><section class="case-detail"><div><p class="mono">02 / ${t.context}</p><h2>${t.detailTitle}</h2><p>${t.detailText}</p></div><figure>${image('zakofy-tours', pl ? 'Lista wycieczek na stronie Zakofy' : 'Zakofy tour listing')}</figure></section>${end}</main>`
const contact = `<main id="main"><section class="contact-layout"><div class="contact-copy"><p class="mono"><span class="status-dot"></span>${t.contact}</p><h1>${t.contactTitle}</h1><p class="contact-description">${t.contactText}</p><div class="direct"><p class="mono">${t.direct}</p><a href="mailto:office@kolbusz.xyz">office@kolbusz.xyz ${arrow}</a></div><div class="contact-mark" aria-hidden="true">↗</div></div><form><div class="form-row"><label>${t.name}<input name="name" autocomplete="name" required></label><label>${t.email}<input name="email" type="email" autocomplete="email" required></label></div><label>${t.message}<textarea name="message" rows="5" required></textarea></label><div class="form-row"><label>${t.budget}<input name="budget"></label><label>${t.timing}<input name="timing"></label></div><button class="submit mono" type="submit">${t.submit}${arrow}</button><p id="form-status" role="status"></p></form></section></main>`
document.querySelector('#app').innerHTML =
  `<a href="#main" class="skip">${t.skip}</a>${header}${scene === 'home' ? home : scene === 'case' ? casePage : contact}<footer><span>${t.footer}</span><div><button data-info="more">${t.services} / ${t.lab}</button><a href="${url('contact')}">${t.contact} ${arrow}</a></div></footer><dialog><button class="close">${t.close} ×</button><h2 id="dialog-title"></h2><p>${t.planning}</p><a href="../2026-09-21-portfolio-sitemap-content-map.md" target="_blank" rel="noopener">${t.docs} ${arrow}</a></dialog><span class="pointer-ring" aria-hidden="true"></span>`
const dialog = document.querySelector('dialog')
document.querySelectorAll('[data-info]').forEach((button) =>
  button.addEventListener('click', () => {
    document.querySelector('#dialog-title').textContent =
      button.dataset.info === 'about' ? t.about : `${t.services} / ${t.lab}`
    dialog.showModal()
  })
)
document.querySelector('.close').addEventListener('click', () => dialog.close())
document.querySelector('form')?.addEventListener('submit', (event) => {
  event.preventDefault()
  document.querySelector('#form-status').textContent = t.demo
})
const reduced = matchMedia('(prefers-reduced-motion:reduce)')
const fine = matchMedia('(hover:hover) and (pointer:fine)')
const ring = document.querySelector('.pointer-ring')
document.addEventListener('pointermove', (event) => {
  if (!motion || reduced.matches || !fine.matches) return
  ring.style.transform = `translate(${event.clientX}px,${event.clientY}px)`
  ring.style.opacity = event.target.closest('a,button') ? '1' : '0'
})
document.addEventListener('pointerleave', () => {
  ring.style.opacity = '0'
})
function syncMotion() {
  document.documentElement.dataset.motion = motion && !reduced.matches ? 'on' : 'off'
  ring.style.opacity = '0'
}
reduced.addEventListener('change', syncMotion)
syncMotion()
const canvas = document.querySelector('#puddle')
if (canvas) startPuddle(canvas)
function startPuddle(canvas) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
    powerPreference: 'high-performance',
    depth: false,
    stencil: false,
  })
  if (!gl) {
    canvas.dataset.renderer = 'unavailable'
    return
  }
  function compile(type, source) {
    const shader = gl.createShader(type)
    if (!shader) throw Error('Shader allocation failed')
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    return shader
  }
  const vertex = compile(gl.VERTEX_SHADER, VERTEX_SRC),
    fragment = compile(gl.FRAGMENT_SHADER, FRAGMENT_SRC)
  const program = gl.createProgram()
  if (!program) throw Error('Program allocation failed')
  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  gl.deleteShader(vertex)
  gl.deleteShader(fragment)
  const vao = gl.createVertexArray(),
    buffer = gl.createBuffer()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW
  )
  const position = gl.getAttribLocation(program, 'aPosition')
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
  gl.useProgram(program)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  const uniforms = Object.fromEntries(
    ['uTime', 'uMouse', 'uResolution', 'uColor', 'uScale', 'uOpacity'].map((name) => [
      name,
      gl.getUniformLocation(program, name),
    ])
  )
  const color = getComputedStyle(document.documentElement)
    .getPropertyValue('--primary-rgb')
    .trim()
    .split(/\s+/)
    .map(Number)
  let width = 1,
    height = 1,
    time = 0,
    mouseX = 0.5,
    mouseY = 0.5,
    targetX = 0.5,
    targetY = 0.5,
    visible = true,
    last = 0,
    raf = 0
  function resize() {
    const rect = canvas.getBoundingClientRect()
    width = rect.width
    height = rect.height
    const dpr = Math.min(devicePixelRatio, 1.5)
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    draw()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) draw()
  }).observe(canvas)
  canvas.parentElement.addEventListener('pointermove', (event) => {
    if (!fine.matches) return
    const rect = canvas.getBoundingClientRect()
    targetX = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width))
    targetY = Math.max(0, Math.min(1, 1 - (event.clientY - rect.top) / rect.height))
  })
  canvas.parentElement.addEventListener('pointerleave', () => {
    targetX = 0.5
    targetY = 0.5
  })
  function draw() {
    const active = motion && !reduced.matches
    mouseX += (active && width >= 768 ? targetX - mouseX : 0.5 - mouseX) * 0.06
    mouseY += (active && width >= 768 ? targetY - mouseY : 0.5 - mouseY) * 0.06
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform1f(uniforms.uTime, time)
    gl.uniform2f(uniforms.uMouse, mouseX, mouseY)
    gl.uniform2f(uniforms.uResolution, width, height)
    gl.uniform3f(uniforms.uColor, ...color)
    gl.uniform1f(uniforms.uScale, width < 768 ? 0.6 : 1)
    gl.uniform1f(uniforms.uOpacity, 1)
    gl.drawArrays(gl.TRIANGLES, 0, 6)
    canvas.dataset.renderer = 'webgl2'
  }
  function tick(now) {
    const delta = Math.min((now - last) / 1000, 0.05)
    last = now
    if (visible && !document.hidden && motion && !reduced.matches) {
      time += delta
      draw()
    }
    raf = requestAnimationFrame(tick)
  }
  resize()
  raf = requestAnimationFrame(tick)
  reduced.addEventListener('change', draw)
  addEventListener(
    'pagehide',
    () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      gl.deleteBuffer(buffer)
      gl.deleteVertexArray(vao)
      gl.deleteProgram(program)
    },
    { once: true }
  )
}
