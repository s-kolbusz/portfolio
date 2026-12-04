// Frame only (not shipped): the list with a gentle lens on the left, the current part's scene and sentence on the right.
// Needs the menu open on the home page and /_menu-frame/how-i-work.jpg served from public/.
;(async () => {
  document.getElementById('frame-css')?.remove()
  document.getElementById('mf-right')?.remove()
  const stops = [...document.querySelectorAll('.ruler__stop')]
  const here = stops.findIndex((s) => s.hasAttribute('data-here'))
  const scale = [1, 0.56, 0.5, 0.46],
    fade = [1, 0.72, 0.58, 0.48]
  stops.forEach((s, i) => {
    const d = Math.min(Math.abs(i - here), 3)
    s.style.setProperty('--k', scale[d])
    s.style.setProperty('--o', fade[d])
  })
  const css = document.createElement('style')
  css.id = 'frame-css'
  css.textContent = `
  .site-menu{--B:min(4.4vw, 8.2vh)}
  .site-menu__route{top:11vh!important}
  .ruler{height:auto!important;display:flex!important;flex-direction:column}
  .ruler__stop{position:relative!important;top:auto!important;width:auto!important;height:calc(var(--B) * .5 * 1.28)!important;display:flex;align-items:center}
  .ruler__stop[data-here]{height:calc(var(--B) * 1.5)!important}
  .ruler__stop a{position:relative!important;inset:auto!important;padding:0 var(--sys-s2) 0 var(--sys-s4)!important}
  .ruler__name,.ruler__stop[data-active] .ruler__name{font-size:calc(var(--B) * var(--k))!important;opacity:var(--o)!important;transform:none!important;line-height:1!important}
  .ruler__done{height:var(--done-h,0)!important}
  .site-menu__word{display:none!important}
  #mf-right{position:absolute;left:50vw;right:var(--sys-margin);display:flex;flex-direction:column;gap:var(--sys-s3)}
  #mf-right .pic{width:100%;aspect-ratio:1600/660;overflow:hidden;border-radius:6px;box-shadow:0 1px 0 rgba(43,38,32,.08),0 22px 48px -28px rgba(43,38,32,.4)}
  #mf-right img{width:100%;height:100%;object-fit:cover;object-position:center bottom;display:block}
  #mf-right .f{font:700 var(--sys-lead)/1.3 'Mattone',system-ui,sans-serif;max-width:36ch;margin:0}`
  document.head.appendChild(css)
  const fact = document.querySelector('.site-menu__word .f')?.textContent ?? ''
  const right = document.createElement('div')
  right.id = 'mf-right'
  right.innerHTML = `<div class="pic"><img src="/_menu-frame/how-i-work.jpg" alt=""></div><p class="f">${fact}</p>`
  document.querySelector('.site-menu').appendChild(right)
  await new Promise((r) => setTimeout(r, 400))
  const ruler = document.querySelector('.ruler').getBoundingClientRect(),
    cur = stops[here].getBoundingClientRect()
  const mid = cur.top + cur.height / 2
  document.querySelector('.ruler').style.setProperty('--done-h', mid - ruler.top + 'px')
  // the picture centred on the current name, kept between the bar and the footer
  const pic = right.querySelector('.pic').getBoundingClientRect(),
    foot = document.querySelector('.site-menu__foot').getBoundingClientRect()
  const top = Math.max(
    ruler.top,
    Math.min(mid - pic.height / 2, foot.top - 24 - right.getBoundingClientRect().height)
  )
  right.style.top = top + 'px'
  const last = stops.at(-1).getBoundingClientRect(),
    rb = right.getBoundingClientRect()
  return `listBottom=${Math.round(last.bottom)} rightTop=${Math.round(rb.top)} rightBottom=${Math.round(rb.bottom)} footTop=${Math.round(foot.top)}`
})()
