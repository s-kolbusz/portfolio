// Frame A "Rozdział" (not shipped): the part you are on as a chapter card (giant number, name, sentence),
// the whole page as a small index on the right. Run in the console with the menu open on /pl or /en.
;(() => {
  document.getElementById('fx-css')?.remove()
  document.getElementById('fx-layer')?.remove()
  const menu = document.querySelector('.site-menu'),
    ruler = menu.querySelector('.ruler')
  const names = [...menu.querySelectorAll('.ruler__name')].map((n) => n.innerHTML)
  const here = +ruler.style.getPropertyValue('--here')
  const fact = menu.querySelector('.site-menu__word .f').textContent
  const pad = (i) => String(i + 1).padStart(2, '0')
  const css = document.createElement('style')
  css.id = 'fx-css'
  css.textContent = `
  nextjs-portal{display:none!important}
  .site-menu__route,.site-menu__word{visibility:hidden!important}
  #fx-layer{position:absolute;inset:0;color:var(--sys-ink)}
  #fx-layer .wm{font-family:'Cabinet Grotesk',system-ui,sans-serif;letter-spacing:-0.035em}
  .a-card{position:absolute;left:var(--sys-margin);top:13vh;width:58vw}
  .a-no{font:900 min(50vh,24vw)/.8 'Mattone',system-ui,sans-serif;letter-spacing:-0.05em;margin-left:-0.02em;white-space:nowrap}
  .a-no sup{font:var(--sys-label)/1 var(--sys-mono);letter-spacing:.12em;color:var(--sys-ink-2);vertical-align:top;position:relative;top:.9em;margin-left:var(--sys-s2)}
  .a-name{margin-top:var(--sys-s3);font:900 min(8.2vh,4vw)/1 'Mattone',system-ui,sans-serif;letter-spacing:-0.02em;white-space:nowrap}
  .a-fact{margin:var(--sys-s2) 0 0;max-width:36ch;font:700 var(--sys-lead)/1.3 'Mattone',system-ui,sans-serif}
  .a-index{position:absolute;right:var(--sys-margin);top:14.5vh;width:min(24vw,340px);--row:min(40px,calc((100vh - 290px)/11));border-left:1px solid var(--sys-ink-2)}
  .a-index::before{content:'';position:absolute;left:-2px;top:0;width:3px;height:calc((${here} + .5)*var(--row));background:var(--sys-ink)}
  .a-index li{position:relative;height:var(--row);display:flex;align-items:center;gap:var(--sys-s2);padding-left:var(--sys-s3);opacity:.62}
  .a-index li.on{opacity:1}
  .a-index li.on::before{content:'';position:absolute;left:-2px;top:50%;width:var(--sys-s2);height:3px;margin-top:-1.5px;background:var(--sys-ink)}
  .a-index .n{font:var(--sys-micro)/1 var(--sys-mono);letter-spacing:.12em;width:2.4em}
  .a-index .t{font:700 calc(var(--row)*.46)/1 'Mattone',system-ui,sans-serif;letter-spacing:-0.01em;white-space:nowrap}
  .a-index .t .wm{font-size:1.18em}
  .a-index .t .wm .acc{color:oklch(0.72 0.14 47);font-weight:500}.a-index .t .wm .str{font-weight:800}
  `
  document.head.appendChild(css)
  const layer = document.createElement('div')
  layer.id = 'fx-layer'
  layer.innerHTML = `<div class="a-card"><div class="a-no">${pad(here)}<sup>/ ${names.length}</sup></div><div class="a-name">${names[here]}</div><p class="a-fact">${fact}</p></div>
  <ol class="a-index">${names.map((n, i) => `<li class="${i === here ? 'on' : ''}"><span class="n">${pad(i)}</span><span class="t">${n}</span></li>`).join('')}</ol>`
  menu.insertBefore(layer, menu.querySelector('.site-menu__foot'))
  const b = (s) => layer.querySelector(s).getBoundingClientRect()
  return JSON.stringify({
    cardBottom: Math.round(b('.a-fact').bottom),
    cardRight: Math.round(b('.a-no').right),
    index: [Math.round(b('.a-index').left), Math.round(b('.a-index').bottom)],
    foot: Math.round(menu.querySelector('.site-menu__foot').getBoundingClientRect().top),
  })
})()
