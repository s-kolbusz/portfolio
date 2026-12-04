const dimensions = [
  [390, 844],
  [1024, 768],
  [1440, 900],
  [1920, 1080],
  [3440, 1440],
]
const labels = ['Phone', 'Landscape tablet', 'Laptop', 'Desktop', 'Ultrawide']
const notes = {
  a: {
    home: 'The blob remains the expressive lead, with a visible Zakofy capture inside the opening composition. Large editorial type introduces the offer; the project is a direct link. On ultrawide, type and imagery grow apart intentionally while the reading measure stays short.',
    case: 'The warm portfolio shell hands over to a deep forest project field. The screenshot is shown intact, separated from portfolio type. A quieter caption explains the context. The blob rests at the edge rather than covering customer imagery.',
    contact:
      'The same serif, spacing and green signature become a calm invitation. A compact form gives the page a clear purpose. There are no sample prices: the real investment range still needs to be agreed.',
  },
  b: {
    home: 'A wide forest-colored scene brings Zakofy into the first frame at a larger scale. The introduction becomes more compact. It offers immediate project presence, but gives the personal organic identity less room and depends more heavily on excellent visual assets.',
    case: 'The customer scene occupies more of the viewport, with a larger image and a compact portfolio heading. This is the treatment to borrow for flagship moments. The screenshot remains readable as a whole rather than becoming a background beneath another title.',
    contact:
      'A broad title leads into a horizontal enquiry composition. The same materials and controls keep continuity. Compare whether this retains enough intimacy and warmth after the large project scenes.',
  },
}
let direction = 'a'
const frame = document.querySelector('#preview')
const control = (id) => document.getElementById(id)
function fit() {
  const [width, height] = dimensions[Number(control('size').value)]
  const scale = Math.min(1, (control('stage').clientWidth - 32) / width)
  frame.style.width = `${width}px`
  frame.style.height = `${height}px`
  frame.style.transform = `scale(${scale})`
  control('frame-wrap').style.width = `${width * scale}px`
  control('frame-wrap').style.height = `${height * scale}px`
  control('caption').textContent =
    `${direction.toUpperCase()} · ${labels[Number(control('size').value)]} · ${width} × ${height} CSS pixels · ${Math.round(scale * 100)}%`
}
function update() {
  const params = new URLSearchParams({
    direction,
    scene: control('scene').value,
    theme: control('theme').value,
    lang: control('lang').value,
    motion: control('motion').checked ? 'on' : 'off',
  })
  frame.src = `scene.html?${params}`
  control('full').href = frame.src
  control('note-title').textContent =
    `${direction.toUpperCase()} / ${control('scene').selectedOptions[0].text}`
  control('note').textContent = notes[direction][control('scene').value]
  document
    .querySelectorAll('[data-direction]')
    .forEach((button) =>
      button.setAttribute('aria-pressed', String(button.dataset.direction === direction))
    )
  fit()
}
document.querySelectorAll('[data-direction]').forEach((button) =>
  button.addEventListener('click', () => {
    direction = button.dataset.direction
    update()
  })
)
for (const id of ['scene', 'theme', 'lang', 'motion'])
  control(id).addEventListener('change', update)
control('size').addEventListener('change', fit)
control('replay').addEventListener('click', update)
new ResizeObserver(fit).observe(control('stage'))
update()
