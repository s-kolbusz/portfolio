// Frame C "Zejście" (not shipped): every part at the same size, each one step lower and one step further right,
// so the page reads as a way down across the whole screen; the step you are on is a landing that holds its sentence,
// and the ink line from the left edge is how far you have come. Run in the console with the menu open on /pl or /en.
;(() => {
  document.getElementById('fx-css')?.remove()
  document.getElementById('fx-layer')?.remove()
  const menu = document.querySelector('.site-menu'),
    ruler = menu.querySelector('.ruler')
  const names = [...menu.querySelectorAll('.ruler__name')].map((n) => n.innerHTML)
  const here = +ruler.style.getPropertyValue('--here')
  const fact = menu.querySelector('.site-menu__word .f').textContent
  const css = document.createElement('style')
  css.id = 'fx-css'
  css.textContent = `
  nextjs-portal{display:none!important}
  .site-menu__route,.site-menu__word{visibility:hidden!important}
  #fx-layer{position:absolute;left:var(--sys-margin);right:var(--sys-margin);top:var(--sys-s6);bottom:calc(var(--sys-s7) + var(--sys-s2));color:var(--sys-ink);display:flex;align-items:center}
  #fx-layer .wm{font-family:'Cabinet Grotesk',system-ui,sans-serif;letter-spacing:-0.035em;font-size:1.16em}
  #fx-layer .wm .acc{color:oklch(0.72 0.14 47);font-weight:500}#fx-layer .wm .str{font-weight:800}
  .c-steps{width:100%;--row:min(46px,calc((100vh - 330px)/11))}
  .c-steps li{position:relative;padding-left:calc(var(--i)*var(--step,80px))}
  .c-steps .t{display:block;width:max-content;font:900 calc(var(--row)*.76)/var(--row) 'Mattone',system-ui,sans-serif;letter-spacing:-0.02em;white-space:nowrap;opacity:.58}
  .c-steps li.on .t{opacity:1}
  .c-steps li.on::before{content:'';position:absolute;left:0;top:calc(var(--row)/2 - 1.5px);width:calc(var(--i)*var(--step,80px) - var(--sys-s2));height:3px;background:var(--sys-ink)}
  .c-fact{max-width:30ch;text-wrap:balance;margin:var(--sys-s1) 0 var(--sys-s3);font:700 var(--sys-lead)/1.3 'Mattone',system-ui,sans-serif}
  `
  document.head.appendChild(css)
  const layer = document.createElement('div')
  layer.id = 'fx-layer'
  layer.innerHTML = `<ol class="c-steps">${names.map((n, i) => `<li class="${i === here ? 'on' : ''}" style="--i:${i}"><span class="t">${n}</span>${i === here ? `<p class="c-fact">${fact}</p>` : ''}</li>`).join('')}</ol>`
  menu.insertBefore(layer, menu.querySelector('.site-menu__foot'))
  // the step: the last name ends at the right margin
  const steps = layer.querySelector('.c-steps'),
    ts = [...steps.querySelectorAll('.t')]
  const last = ts[ts.length - 1].getBoundingClientRect().width
  const step = (steps.clientWidth - last) / (names.length - 1)
  steps.style.setProperty('--step', `${step.toFixed(1)}px`)
  window.__m = () => {
    const l = steps.getBoundingClientRect()
    return JSON.stringify({
      vw: innerWidth,
      phase: menu.dataset.phase,
      here,
      step: Math.round(step),
      top: Math.round(l.top),
      bottom: Math.round(l.bottom),
      over: ts
        .map((t) => Math.round(t.getBoundingClientRect().right))
        .filter((r) => r > innerWidth - l.left + 1),
      foot: Math.round(menu.querySelector('.site-menu__foot').getBoundingClientRect().top),
    })
  }
  return window.__m()
})()
