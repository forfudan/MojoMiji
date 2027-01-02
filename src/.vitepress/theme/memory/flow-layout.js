// Works out where everything in a flow diagram goes. The input is what
// flow-parse.js returns; the output is the same kind of scene as layout.js
// makes for a memory diagram. The classes that start with `fl-` are for flow
// diagrams only.
//
// Each layer of boxes is centred. An arrow to the next layer runs in the gap
// between the two. An arrow that skips a layer, or that goes back up, runs
// through a lane at the side of the figure: down on the left, up on the right.
import { MARGIN, PAD_X, SMALL, textWidth, plain, segments, elbow, head, scene } from "./layout.js"

const LINE_H = 18
const PAD_Y = 9
const BOX_GAP = 56 // between two boxes of a layer
const GAP = 46 // between two layers
const LANE = 20
const PORT = 18 // between two arrowheads on one box

export function layoutFlow(spec) {
  const items = []
  const add = (kind, props) =>
    items.push(kind === "text" ? { kind, ...props, parts: segments(props.text) } : { kind, ...props })
  const layers = spec.layers.map((l) => l.map((b) => ({ ...b })))
  const arrows = spec.arrows.map((a) => ({ ...a }))
  const box = (p) => layers[p.layer][p.col]
  const sideways = (a) => a.f.layer === a.t.layer
  const near = (a) => a.t.layer === a.f.layer + 1
  const far = arrows.filter((a) => !sideways(a) && !near(a))
  const downs = far.filter((a) => a.t.layer > a.f.layer)
  const ups = far.filter((a) => a.t.layer < a.f.layer)

  // Sizes. A label on a sideways arrow widens the gap it runs through.
  for (const l of layers) {
    for (const b of l) {
      b.w = Math.max(72, textWidth(b.head) + 2 * PAD_X + 8, ...b.lines.map((t) => textWidth(t, 12) + 2 * PAD_X))
      b.h = 2 * PAD_Y + LINE_H * (1 + b.lines.length)
    }
    l.h = Math.max(...l.map((b) => b.h))
  }
  const gapAfter = (li, c) =>
    Math.max(BOX_GAP, ...arrows.filter((a) => sideways(a) && a.f.layer === li && Math.min(a.f.col, a.t.col) === c)
      .map((a) => textWidth(a.label, SMALL) + 26))
  // Layers with the same number of boxes share their columns, so that the
  // boxes stand under each other.
  for (const n of new Set(layers.map((l) => l.length))) {
    const same = layers.filter((l) => l.length === n)
    for (let c = 0; c < n; c++) {
      // Single boxes keep their own width, unless the figure is one column.
      const share = n > 1 || same.length === layers.length
      const w = Math.max(...same.map((l) => l[c].w))
      const g = Math.max(...same.map((l) => gapAfter(layers.indexOf(l), c)))
      for (const l of same) {
        if (share) l[c].w = w
        l[c].gap = g
      }
    }
  }
  layers.forEach((l) => {
    l.w = l.reduce((s, b, c) => s + b.w + (c ? l[c - 1].gap : 0), 0)
  })
  const laneLabel = (as) => Math.max(0, ...as.map((a) => textWidth(a.label, SMALL)))
  const leftRoom = downs.length ? downs.length * LANE + laneLabel(downs) + 8 : 0
  const inner = Math.max(...layers.map((l) => l.w))
  const center = MARGIN + leftRoom + inner / 2
  let y = MARGIN
  layers.forEach((l) => {
    let x = center - l.w / 2
    l.forEach((b, c) => {
      b.x = x
      b.y = y
      b.h = l.h
      x += b.w + b.gap
    })
    l.y = y
    y += l.h + GAP
  })
  const bottom = y - GAP

  // Where the arrows leave and enter a box: side by side, in the order of
  // where the other end is, so that they do not cross.
  const mid = (p) => box(p).x + box(p).w / 2
  const port = (a, end) => {
    const p = a[end]
    const other = end === "f" ? "t" : "f"
    const mates = arrows.filter((b) => near(b) && b[end].layer === p.layer && b[end].col === p.col)
      .sort((b, c) => mid(b[other]) - mid(c[other]))
    return mid(p) + (mates.indexOf(a) - (mates.length - 1) / 2) * Math.min(PORT * 2, (box(p).w - 24) / Math.max(1, mates.length - 1))
  }
  const tone = (a) => (a.look ? ` fl-${a.look}` : "")
  const draw = (a, pts, dir, note) => {
    const tip = pts[pts.length - 1]
    const back = { down: [0, -6], up: [0, 6], left: [6, 0], right: [-6, 0] }[dir]
    add("path", { cls: `ml-arrow${tone(a)}`, d: elbow([...pts.slice(0, -1), [tip[0] + back[0], tip[1] + back[1]]]) })
    add("polygon", { cls: `ml-head${tone(a)}`, points: head(tip, dir) })
    if (a.label) add("text", { cls: `fl-note${tone(a)}`, ...note, text: a.label })
  }

  let right = MARGIN + leftRoom + inner
  let left = MARGIN + leftRoom
  const reach = (note, w) => {
    const x0 = note.anchor === "start" ? note.x : note.anchor === "end" ? note.x - w : note.x - w / 2
    right = Math.max(right, x0 + w)
    return note
  }
  for (const a of arrows) {
    const f = box(a.f)
    const t = box(a.t)
    const w = textWidth(a.label, SMALL)
    if (sideways(a)) {
      const go = a.t.col > a.f.col
      const x0 = go ? f.x + f.w : f.x
      const x1 = go ? t.x : t.x + t.w
      const yy = f.y + f.h / 2
      draw(a, [[x0, yy], [x1, yy]], go ? "right" : "left", { x: (x0 + x1) / 2, y: yy - 9, anchor: "middle" })
    } else if (near(a)) {
      let x0 = port(a, "f")
      let x1 = port(a, "t")
      // Straight when the two boxes stand over each other and it is the only
      // arrow at both of its ends.
      const alone = (end) => arrows.filter((b) => near(b) && b[end].layer === a[end].layer && b[end].col === a[end].col).length === 1
      if (alone("t") && alone("f") && x0 > t.x + 10 && x0 < t.x + t.w - 10) x1 = x0
      if (Math.abs(x0 - x1) < 14) x1 = x0 // no small steps
      const y0 = f.y + f.h
      const y1 = t.y
      const m = (y0 + y1) / 2 - 4
      const pts = x0 === x1 ? [[x0, y0], [x1, y1]] : [[x0, y0], [x0, m], [x1, m], [x1, y1]]
      // The label stands beside the arrowhead, on the outer side if there is
      // room for it.
      const outer = x1 < x0 && x1 - 8 - w > MARGIN
      draw(a, pts, "down", reach({ x: outer ? x1 - 8 : x1 + 8, y: y1 - 13, anchor: outer ? "end" : "start" }, w))
    }
  }
  const midY = (b) => b.y + b.h / 2
  downs.forEach((a, k) => {
    const lane = left - 4 - LANE * (k + 1) + 8
    const f = box(a.f)
    const t = box(a.t)
    draw(a, [[f.x, midY(f)], [lane, midY(f)], [lane, midY(t) - 6], [t.x, midY(t) - 6]], "right",
      { x: lane - 6, y: (midY(f) + midY(t)) / 2, anchor: "end" })
  })
  const upRoom = right
  ups.forEach((a, k) => {
    const lane = upRoom + LANE * (k + 1) - 2
    const f = box(a.f)
    const t = box(a.t)
    draw(a, [[f.x + f.w, midY(f)], [lane, midY(f)], [lane, midY(t) + 6], [t.x + t.w, midY(t) + 6]], "left",
      reach({ x: lane + 6, y: (midY(f) + midY(t)) / 2, anchor: "start" }, textWidth(a.label, SMALL)))
    right = Math.max(right, lane + 2)
  })

  for (const b of layers.flat()) {
    if (b.empty) continue
    const look = b.look ? ` mt-${b.look}` : ""
    if (b.look) add("rect", { cls: "mt-under", x: b.x, y: b.y, w: b.w, h: b.h, rx: 6 })
    add("rect", { cls: `mt-cell fl-box${look}`, x: b.x, y: b.y, w: b.w, h: b.h, rx: 6 })
    const y0 = b.y + b.h / 2 - (b.lines.length * LINE_H) / 2
    add("text", { cls: "ml-name fl-head", x: b.x + b.w / 2, y: y0, text: b.head, anchor: "middle" })
    b.lines.forEach((t, k) => add("text", { cls: "mt-note", x: b.x + b.w / 2, y: y0 + (k + 1) * LINE_H, text: t, anchor: "middle" }))
  }
  const label = plain(spec.title) || "Flow: " + arrows.map((a) => `${plain(box(a.f).head)} to ${plain(box(a.t).head)}${a.label ? ` (${plain(a.label)})` : ""}`).join(", ")
  return scene(items, right + MARGIN, bottom + MARGIN, spec.title, label)
}
