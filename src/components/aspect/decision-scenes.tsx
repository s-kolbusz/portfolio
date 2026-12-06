import { PHOTO } from './photo'

/**
 * The three decisions, each shown at work in a small scene that the scroll plays forward and back
 * (aspect-motion.tsx gives every `data-part` its move). Pictures of what the code beside them says,
 * so they are hidden from screen readers: the code and the text carry the meaning.
 */

/**
 * 0.2.0: what the wrong number did on a page. On the left the whole photo with the editor's point on
 * the fisherman, then Payload's crop. On the right the page's narrow card, which places the cropped
 * image by focalX: 0.1.0 handed it 30 (a share of the whole photo) and cut him off at the edge; 0.2.0
 * counts it again in the crop's terms, 12.5, and the card brings him back. The cross is the editor's
 * point and stays; a green line is the point the page reads from the number, on the photo and in the
 * card, and it travels onto him as the number is counted again. The photo fills the
 * square by its height from the left, which puts him at 30% of its width, as the code's numbers say.
 */
export function FocalScene() {
  const photo = { backgroundImage: `url(${PHOTO.src})` }
  return (
    <div className="apx-scene apx-focal" data-scene="focal" aria-hidden="true">
      <div className="apx-focal__full">
        <div className="apx-focal__photo" style={photo} />
        <div className="apx-focal__out" data-part="out" />
        <div className="apx-focal__frame" data-part="frame" />
        <div
          className="apx-focal__cross"
          data-part="cross"
          style={{ top: `${PHOTO.subject.y}%` }}
        />
        {/* where the page reads the point from the number: beside him at 30, on him at 12.5 */}
        <div className="apx-focal__pin" data-part="pin" />
        <p className="apx-focal__read">
          focalX = <b data-count="30:12.5">12.5</b>
        </p>
      </div>
      <div className="apx-focal__card" data-part="card">
        <div className="apx-focal__crop" data-part="crop" style={photo} />
        <div className="apx-focal__pin apx-focal__pin--card" data-part="pin-card" />
        <span className="apx-focal__tag">page</span>
      </div>
    </div>
  )
}

/**
 * 0.3.0: a product card with its two overlays. The title gets longer, the solid band grows from its
 * minimum towards its dashed maximum, and the photo moves up under it, as the plugin moves it.
 */
export function ZoneScene() {
  return (
    <div className="apx-scene apx-zone" data-scene="zone" aria-hidden="true">
      <div
        className="apx-zone__photo"
        data-part="photo"
        style={{ backgroundImage: `url(${PHOTO.src})` }}
      />
      <div className="apx-zone__chips">Chips · 0.12</div>
      <div className="apx-zone__range">
        <span>max 0.4</span>
      </div>
      <span className="apx-zone__min">min 0.22</span>
      <div className="apx-zone__solid" data-part="solid" />
      <span className="apx-zone__label" data-part="label">
        Title + price
      </span>
      <span className="apx-zone__line apx-zone__line--1" data-part="line" />
      <span className="apx-zone__line apx-zone__line--2" data-part="line" />
      <span className="apx-zone__line apx-zone__line--3" data-part="line" />
    </div>
  )
}

/**
 * 0.4.0: the import graph the tests check. The playground's source and its built files reach for
 * Payload and stop at a wall; the Payload field component still reaches it.
 */
export function GraphScene() {
  return (
    <div className="apx-scene apx-imports" data-scene="imports" aria-hidden="true">
      <p className="apx-imports__node">playground · src</p>
      <p className="apx-imports__node">playground · dist</p>
      <p className="apx-imports__node">field component</p>
      <span className="apx-imports__drop" data-part="drop" />
      <span className="apx-imports__drop" data-part="drop" />
      <span className="apx-imports__drop" data-part="drop" />
      <span className="apx-imports__wall" data-part="wall" />
      <p className="apx-imports__node apx-imports__node--payload">payload</p>
    </div>
  )
}
