// Frame B "Soczewka" (not shipped): one centred column; the part you are on is set at hero size and the
// others shrink with their distance from it, so the list reads like a lens held over the page.
// Run in the console with the menu open on /pl or /en.
;(() => {
  document.getElementById('fx-css')?.remove()
  document.getElementById('fx-layer')?.remove()
  const menu = document.querySelector('.site-menu'),
    ruler = menu.querySelector('.ruler')
  const names = [...menu.querySelectorAll('.ruler__name')].map((n) => n.innerHTML)
  const here = +ruler.style.getPropertyValue('--here')
  const fact = menu.querySelector('.site-menu__word .f').textContent
  const mark = document.documentElement.lang === 'pl' ? 'tutaj' : 'here'
  const pad = (i) => String(i + 1).padStart(2, '0')
  const SIZE = [11.6, 5.5, 4, 3.15, 2.7, 2.5, 2.4] // vh, by distance from the current part
  const INK = [1, 0.8, 0.68, 0.6, 0.55, 0.52, 0.5]
  const at = (list, d) => list[Math.min(d, list.length - 1)]
  const css = document.createElement('style')
  css.id = 'fx-css'
  css.textContent = `
  nextjs-portal{display:none!important}
  .site-menu__route,.site-menu__word{visibility:hidden!important}
  #fx-layer{position:absolute;left:var(--sys-margin);right:var(--sys-margin);top:var(--sys-s6);bottom:calc(var(--sys-s7) + var(--sys-s2));color:var(--sys-ink);display:flex;align-items:center;justify-content:center}
  #fx-layer .wm{font-family:'Cabinet Grotesk',system-ui,sans-serif;letter-spacing:-0.035em;font-size:1.16em}
  #fx-layer .wm .acc{color:oklch(0.72 0.14 47);font-weight:500}#fx-layer .wm .str{font-weight:800}
  .b-lens{display:flex;flex-direction:column;align-items:center;width:100%}
  .b-lens li{font:900 calc(var(--s)*1vh)/1.26 'Mattone',system-ui,sans-serif;letter-spacing:-0.02em;white-space:nowrap;opacity:var(--o)}
  .b-lens li.on{position:relative;width:100%;text-align:center;font-size:min(calc(var(--s)*1vh),7.6vw);line-height:1;padding:.14em 0 .1em}
  .b-lens li.on::before,.b-lens li.on::after{position:absolute;top:50%;font:var(--sys-label)/1 var(--sys-mono);letter-spacing:.12em;color:var(--sys-ink-2);transform:translateY(-50%)}
  .b-lens li.on::before{content:'${pad(here)} / ${names.length}';left:0}
  .b-lens li.on::after{content:'${mark}';right:0;text-transform:uppercase}
  .b-fact{max-width:46ch;margin:var(--sys-s1) 0 var(--sys-s3);text-align:center;text-wrap:balance;font:700 var(--sys-lead)/1.3 'Mattone',system-ui,sans-serif}
  `
  document.head.appendChild(css)
  const layer = document.createElement('div')
  layer.id = 'fx-layer'
  layer.innerHTML = `<ol class="b-lens">${names
    .map((n, i) => {
      const d = Math.abs(i - here)
      return `<li class="${d ? '' : 'on'}" style="--s:${at(SIZE, d)};--o:${at(INK, d)}">${n}</li>${d ? '' : `<p class="b-fact">${fact}</p>`}`
    })
    .join('')}</ol>`
  menu.insertBefore(layer, menu.querySelector('.site-menu__foot'))
  window.__m = () => {
    const l = layer.querySelector('.b-lens').getBoundingClientRect(),
      on = layer.querySelector('.on')
    return JSON.stringify({
      vw: innerWidth,
      phase: menu.dataset.phase,
      top: Math.round(l.top),
      bottom: Math.round(l.bottom),
      nameW: on.scrollWidth,
      boxW: on.clientWidth,
      foot: Math.round(menu.querySelector('.site-menu__foot').getBoundingClientRect().top),
    })
  }
  return window.__m()
})()
