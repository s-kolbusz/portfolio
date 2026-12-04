const sizes = [
  [390, 844],
  [1024, 768],
  [1440, 900],
  [1920, 1080],
  [3440, 1440],
]
const get = (id) => document.getElementById(id)
const frame = get('preview')
function fit() {
  const [width, height] = sizes[Number(get('size').value)]
  const scale = Math.min(1, (get('stage').clientWidth - 32) / width)
  Object.assign(frame.style, {
    width: `${width}px`,
    height: `${height}px`,
    transform: `scale(${scale})`,
  })
  Object.assign(get('frame-wrap').style, {
    width: `${width * scale}px`,
    height: `${height * scale}px`,
  })
  get('caption').textContent =
    `Refinement 01 · ${width} × ${height} CSS pixels · ${Math.round(scale * 100)}%`
}
function update() {
  const query = new URLSearchParams({
    scene: get('scene').value,
    theme: get('theme').value,
    lang: get('lang').value,
    motion: get('motion').checked ? 'on' : 'off',
  })
  frame.src = `scene.html?${query}`
  get('full').href = frame.src
  fit()
}
for (const id of ['scene', 'theme', 'lang', 'motion']) get(id).addEventListener('change', update)
get('size').addEventListener('change', fit)
get('replay').addEventListener('click', update)
frame.addEventListener('load', () => {
  const scene = new URL(frame.contentWindow.location.href).searchParams.get('scene')
  if (['home', 'case', 'contact'].includes(scene)) get('scene').value = scene
  get('full').href = frame.contentWindow.location.href
})
new ResizeObserver(fit).observe(get('stage'))
update()
