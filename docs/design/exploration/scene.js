const params = new URLSearchParams(location.search)
const variant = params.get('direction') === 'b' ? 'b' : 'a'
const scene = ['home', 'case', 'contact'].includes(params.get('scene'))
  ? params.get('scene')
  : 'home'
const lang = params.get('lang') === 'pl' ? 'pl' : 'en'
document.documentElement.lang = lang
document.body.dataset.direction = variant
document.body.dataset.scene = scene
document.body.dataset.theme = params.get('theme') === 'dark' ? 'dark' : 'light'
document.body.dataset.motion = params.get('motion') === 'on' ? 'on' : 'off'
const copy = {
  en: {
    work: 'Work',
    about: 'About',
    contact: 'Contact',
    home: 'Home',
    menu: 'More',
    services: 'Services',
    lab: 'Lab',
    intro: 'Independent design & development',
    title: 'A presence<br>worth <em>exploring.</em>',
    description:
      'Distinctive websites, from first idea to launch. Built around your business, with care in every interaction.',
    explore: 'Explore the work',
    selected: 'Selected work',
    projectType: 'A digital home for mountain experiences',
    caseTitle: 'An invitation<br>to the mountains.',
    caseIntro: 'Zakofy brings private tours and mountain experiences into one place to explore.',
    caseLabel: 'Zakofy / Website',
    view: 'View project',
    all: 'All work',
    context: 'The experience',
    contextText:
      'A clear way into the offer, with room for the destination to speak. The next study will pair the finished interface with original project imagery.',
    next: 'Have something in mind?',
    talk: 'Let’s make<br>something <em>matter.</em>',
    contactIntro:
      'Tell me what you have in mind. A new website, a collaboration, or a conversation about what comes next.',
    email: 'Or write directly',
    name: 'Your name',
    emailLabel: 'Email address',
    message: 'What are you planning?',
    budget: 'Budget · optional',
    timing: 'Timing · optional',
    send: 'Start a conversation',
    demo: 'Visual study only — no message was sent.',
    placeholder: 'A little about your business and what you want to change…',
    footer: 'Based in Zakopane. Working beyond it.',
    aboutText:
      'Independent designer and developer. Complete websites, digital products and frontend collaboration.',
    labText: 'Experiments and 3D printing will have a dedicated home.',
    close: 'Close',
    draft: 'Visual study — this supporting page is outlined in the sitemap.',
  },
  pl: {
    work: 'Realizacje',
    about: 'O mnie',
    contact: 'Kontakt',
    home: 'Strona główna',
    menu: 'Więcej',
    services: 'Usługi',
    lab: 'Lab',
    intro: 'Niezależne projektowanie i tworzenie stron',
    title: 'Strony, które<br>chce się <em>odkrywać.</em>',
    description:
      'Wyraziste strony internetowe, od pierwszego pomysłu do publikacji. Wokół Twojej marki, z dbałością o każdą interakcję.',
    explore: 'Zobacz realizacje',
    selected: 'Wybrane realizacje',
    projectType: 'Cyfrowy początek górskiej przygody',
    caseTitle: 'Zaproszenie<br>w góry.',
    caseIntro: 'Zakofy to miejsce odkrywania prywatnych wycieczek i górskich doświadczeń.',
    caseLabel: 'Zakofy / Strona internetowa',
    view: 'Zobacz projekt',
    all: 'Wszystkie realizacje',
    context: 'Doświadczenie',
    contextText:
      'Czytelna droga do oferty i przestrzeń, w której przemawia miejsce. Kolejne studium połączy gotowy interfejs z oryginalnymi materiałami projektu.',
    next: 'Masz coś na myśli?',
    talk: 'Stwórzmy coś<br><em>znaczącego.</em>',
    contactIntro: 'Opowiedz, co planujesz. Nowa strona, współpraca lub rozmowa o kolejnym kroku.',
    email: 'Lub napisz bezpośrednio',
    name: 'Twoje imię',
    emailLabel: 'Adres e-mail',
    message: 'Co planujesz?',
    budget: 'Budżet · opcjonalnie',
    timing: 'Termin · opcjonalnie',
    send: 'Zacznijmy rozmowę',
    demo: 'To studium wizualne — wiadomość nie została wysłana.',
    placeholder: 'Kilka słów o Twojej firmie i tym, co chcesz zmienić…',
    footer: 'Z Zakopanego. Bez ograniczeń.',
    aboutText:
      'Niezależny projektant i developer. Kompleksowe strony, produkty cyfrowe i współpraca frontendowa.',
    labText: 'Eksperymenty i druk 3D znajdą tu własne miejsce.',
    close: 'Zamknij',
    draft: 'Studium wizualne — tę stronę opisuje mapa treści.',
  },
}[lang]
const route = (name) => {
  const next = new URLSearchParams(params)
  next.set('scene', name)
  return `scene.html?${next}`
}
const blob = `<svg class="blob" viewBox="0 0 500 520" aria-hidden="true"><defs><radialGradient id="organic" cx="28%" cy="24%" r="86%"><stop offset="0" stop-color="#bad584"/><stop offset=".35" stop-color="#70a854"/><stop offset=".73" stop-color="#337c4e"/><stop offset="1" stop-color="#194b38"/></radialGradient></defs><path fill="url(#organic)" d="M250 27C328-7 402 34 414 105C420 145 395 162 426 202C497 267 480 351 426 378C387 398 345 370 325 416C291 503 183 508 150 440C128 394 129 373 77 358C-3 334 5 251 59 211C90 187 76 153 87 115C101 59 172 74 198 53C212 42 229 36 250 27Z"/></svg>`
const picture = `<img src="../../../public/images/projects/gallery/zakofy-hero.webp" width="1440" height="813" alt="${lang === 'en' ? 'Zakofy website showing mountain tours and a lake in the Tatras' : 'Strona Zakofy z ofertą wycieczek i widokiem jeziora w Tatrach'}" fetchpriority="high">`
const arrow = '<span class="arrow" aria-hidden="true">↗</span>'
const nav = `<header class="site-header"><a class="signature" href="${route('home')}" aria-label="Sebastian Kolbusz — ${copy.home}">Sebastian Kolbusz<span class="signature-dot"></span></a><nav aria-label="${lang === 'en' ? 'Primary navigation' : 'Nawigacja główna'}"><a href="${route('home')}#work">${copy.work}</a><button data-panel="about">${copy.about}</button><a href="${route('contact')}" ${scene === 'contact' ? 'aria-current="page"' : ''}>${copy.contact}</a></nav><button class="more" aria-label="${copy.menu}" data-panel="more">+</button></header>`
const foot = `<footer class="site-footer"><span>${copy.footer}</span><a href="${route('contact')}">office@kolbusz.xyz ${arrow}</a><button data-panel="more">${copy.services} / ${copy.lab}</button></footer>`
const home = `<main id="main"><section class="home-opening"><div class="intro-text"><p class="kicker">${copy.intro}</p><h1>${copy.title}</h1><div class="intro-bottom"><p class="description">${copy.description}</p><a class="cta" href="#work">${copy.explore}${arrow}</a></div></div><div class="organic-stage">${blob}<span class="quiet-caption">Sebastian Kolbusz / 2026</span></div><a class="work-preview" id="work" href="${route('case')}"><div class="preview-head"><span>${copy.selected} / 01</span>${arrow}</div><div class="media-frame">${picture}</div><div class="preview-caption"><h2>Zakofy</h2><p>${copy.projectType}</p><span class="project-open">${copy.view} ${arrow}</span></div></a></section><section class="home-ending"><p class="kicker">${copy.next}</p><a href="${route('contact')}">${copy.contact} ${arrow}</a></section></main>`
const casePage = `<main id="main"><section class="case-intro"><a class="back" href="${route('home')}#work">← ${copy.all}</a><div class="case-heading"><div><p class="kicker">${copy.caseLabel}</p><h1>${copy.caseTitle}</h1></div><p class="description">${copy.caseIntro}</p></div></section><section class="project-scene"><div class="project-image">${picture}</div><div class="scene-caption"><span>Zakofy / 2026</span><span>${copy.projectType}</span></div></section><section class="case-context"><div>${blob}</div><p class="kicker">${copy.context}</p><p class="context-body">${copy.contextText}</p><a class="cta" href="${route('contact')}">${copy.next}${arrow}</a></section></main>`
const contactPage = `<main id="main"><section class="contact-layout"><div class="contact-intro"><p class="kicker">${copy.contact}</p><h1>${copy.talk}</h1><p class="description">${copy.contactIntro}</p><div class="direct-email"><span>${copy.email}</span><a href="mailto:office@kolbusz.xyz">office@kolbusz.xyz ${arrow}</a></div><div class="contact-organic">${blob}</div></div><form class="contact-form"><div class="form-row"><label>${copy.name}<input name="name" autocomplete="name" required></label><label>${copy.emailLabel}<input name="email" type="email" autocomplete="email" required></label></div><label>${copy.message}<textarea name="message" rows="4" placeholder="${copy.placeholder}" required></textarea></label><div class="form-row"><label>${copy.budget}<input name="budget"></label><label>${copy.timing}<input name="timing"></label></div><button class="cta" type="submit">${copy.send}${arrow}</button><p id="form-status" role="status"></p></form></section></main>`
document.querySelector('#app').innerHTML =
  `<a class="skip" href="#main">${lang === 'en' ? 'Skip to content' : 'Przejdź do treści'}</a>${nav}${scene === 'case' ? casePage : scene === 'contact' ? contactPage : home}${foot}<dialog id="panel"><button class="dialog-close">${copy.close} ×</button><div id="panel-body"></div></dialog><span class="cursor-orbit" aria-hidden="true"></span>`
const panel = document.querySelector('#panel')
document.querySelectorAll('[data-panel]').forEach((button) =>
  button.addEventListener('click', () => {
    document.querySelector('#panel-body').innerHTML =
      button.dataset.panel === 'about'
        ? `<p class="kicker">${copy.about}</p><h2>Sebastian<br>Kolbusz.</h2><p>${copy.aboutText}</p><p class="study-note">${copy.draft}</p><a class="cta" href="${route('contact')}">${copy.contact}${arrow}</a>`
        : `<h2>${copy.menu}</h2><p>${copy.services} / ${copy.lab}</p><p>${copy.labText}</p><p class="study-note">${copy.draft}</p><a class="cta" href="${route('contact')}">${copy.contact}${arrow}</a>`
    panel.showModal()
  })
)
document.querySelector('.dialog-close').addEventListener('click', () => panel.close())
document.querySelector('form')?.addEventListener('submit', (event) => {
  event.preventDefault()
  document.querySelector('#form-status').textContent = copy.demo
})
const finePointer = matchMedia('(hover:hover) and (pointer:fine)')
const reducedMotion = matchMedia('(prefers-reduced-motion:reduce)')
const orbit = document.querySelector('.cursor-orbit')
document.addEventListener('pointermove', (event) => {
  if (!finePointer.matches || reducedMotion.matches || document.body.dataset.motion !== 'on') return
  const target = event.target.closest('a,button')
  orbit.style.transform = `translate(${event.clientX}px,${event.clientY}px)`
  orbit.style.opacity = target ? '1' : '0'
})
document.addEventListener('pointerleave', () => {
  orbit.style.opacity = '0'
})
reducedMotion.addEventListener('change', () => {
  orbit.style.opacity = '0'
})
