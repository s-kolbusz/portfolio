// Frame only (not shipped): names upright, evenly spaced, alternating above and below the ruler, each tied to its tick by a callout line.
;(() => {
  document.getElementById('frame-css')?.remove()
  document.getElementById('frame-layer')?.remove()
  const css = document.createElement('style')
  css.id = 'frame-css'
  css.textContent = `
  .ruler__name{display:none!important}
  #frame-layer{position:absolute;inset:0;pointer-events:none}
  #frame-layer svg{position:absolute;left:0;top:0;overflow:visible}
  #frame-layer .lb{position:absolute;white-space:nowrap;font:700 17px/1 'Mattone',system-ui,sans-serif;letter-spacing:-0.01em;color:var(--sys-ink);opacity:.62;transform:translateX(-50%)}
  #frame-layer .lb.on{opacity:1}
  #frame-layer .lb.on::after{content:'';position:absolute;left:0;right:0;bottom:-6px;height:2px;background:var(--sys-ink)}
  #frame-layer .lb .wm,#frame-layer .lb .wm *{font:inherit;letter-spacing:inherit}
  `
  document.head.appendChild(css)
  const route = document.querySelector('.site-menu__route'),
    ruler = route.querySelector('.ruler')
  const layer = document.createElement('div')
  layer.id = 'frame-layer'
  route.appendChild(layer)
  const W = ruler.getBoundingClientRect().width
  const stops = [...ruler.querySelectorAll('.ruler__stop')]
  const n = stops.length
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('width', W)
  svg.setAttribute('height', 1)
  layer.appendChild(svg)
  const up = [],
    down = []
  stops.forEach((s, i) => (i % 2 ? down : up).push(i))
  const place = (list, row) =>
    list.forEach((i, k) => {
      const s = stops[i]
      const tick = s.getBoundingClientRect().left - ruler.getBoundingClientRect().left
      const slot = (W * (k + 0.5)) / list.length
      const lb = document.createElement('span')
      lb.className = 'lb' + (s.hasAttribute('data-active') ? ' on' : '')
      lb.innerHTML = s.querySelector('.ruler__name').innerHTML
      const y = row < 0 ? -64 : 52
      lb.style.left = slot + 'px'
      lb.style.top = (row < 0 ? y - 17 : y) + 'px'
      layer.appendChild(lb)
      const bend = row < 0 ? -30 : 30
      const p = document.createElementNS(ns, 'path')
      const ly = row < 0 ? y + 10 : y - 10
      p.setAttribute('d', `M${tick},${row < 0 ? -8 : 8} L${tick},${bend} L${slot},${ly}`)
      p.setAttribute('fill', 'none')
      p.setAttribute('stroke', 'currentColor')
      p.setAttribute('stroke-width', s.hasAttribute('data-active') ? 1.5 : 1)
      p.style.color = 'var(--sys-ink)'
      p.style.opacity = s.hasAttribute('data-active') ? 1 : 0.45
      svg.appendChild(p)
    })
  place(up, -1)
  place(down, 1)
  return 'frame on'
})()
