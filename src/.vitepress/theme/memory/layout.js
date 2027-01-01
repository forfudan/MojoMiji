// Works out where everything in a memory diagram goes. The input is what
// parse.js returns; the output is a flat list of shapes in SVG coordinates.
// Nothing here knows about colours: every shape carries a class, and the
// stylesheet in MemoryLayout.vue decides what the class looks like.
//
// All text is monospace, so a string's width is its length times one
// character's advance. That is what makes the layout possible without a
// browser. The advance is taken a little wider than Inconsolata's (0.5em), so
// that a fallback font such as Menlo (0.6em) still fits in the boxes. A wide
// character, such as a Chinese one, takes about 1em.
//
// values-layout.js draws ```values figures with the sizes and helpers that
// are exported here, so that the two kinds of figure look alike.

const FONT = 13 // px, text in the boxes
const CHAR = FONT * 0.6
export const SMALL = 11 // px, region tag and arrow labels
export const ROW_H = 28
export const NAME_H = 26
export const PAD_X = 10 // inside a box, left and right of the text
const MIN_COL = 44
export const MARGIN = 6
export const REGION_PAD = 12
export const HEADER_H = 20 // the "STACK  caption" line
const LABEL_GAP = 14 // between the row labels and the boxes
const BLOCK_GAP = 50 // between two blocks, where the arrows run
const LANE = 22 // below or above a block, for an arrow that comes back to it

// Text between backticks is drawn as code, as in Markdown; the backticks
// themselves take no room.
const WIDE = /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60\uffe0-\uffe6\u{1f300}-\u{1faff}\u{20000}-\u{3fffd}]/u
export const textWidth = (s, size = FONT) =>
  [...s.replace(/`/g, "")].reduce((w, ch) => w + size * (WIDE.test(ch) ? 1 : 0.6), 0)
// The STACK / HEAP tag: monospace too, with 0.08em between the letters.
export const tagWidth = (s) => s.length * SMALL * 0.68
export const segments = (s) =>
  s.split("`").map((text, i) => ({ text, code: i % 2 === 1 })).filter((p) => p.text)
export const plain = (s) => s.replace(/`/g, "")

export function layout(spec) {
  const items = []
  const add = (kind, props) =>
    items.push(kind === "text" ? { kind, ...props, parts: segments(props.text) } : { kind, ...props })

  const labelW = Math.max(
    0,
    ...spec.blocks.flatMap((b) => b.rows.map((r) => textWidth(r.label))),
  )
  const left = MARGIN + REGION_PAD
  const gridX = left + (labelW ? labelW + LABEL_GAP : 0)

  // Column widths, block by block. Single cells first, then the wide ones
  // spread whatever they still need over the columns they cover.
  const cols = spec.blocks.map((b) => {
    const w = Array(b.width).fill(MIN_COL)
    const all = b.rows.flatMap((r) => r.cells).concat(b.names || [], b.namesBelow || [])
    for (const c of all.filter((c) => c.cols === 1)) {
      w[c.col] = Math.max(w[c.col], textWidth(c.text) + 2 * PAD_X)
    }
    for (const c of all.filter((c) => c.cols > 1).sort((a, b) => a.cols - b.cols)) {
      const have = w.slice(c.col, c.col + c.cols).reduce((s, x) => s + x, 0)
      const need = textWidth(c.text) + 2 * PAD_X
      if (need > have) {
        for (let k = c.col; k < c.col + c.cols; k++) w[k] += (need - have) / c.cols
      }
    }
    return w
  })
  const colX = cols.map((w) => {
    const xs = [gridX]
    for (const x of w) xs.push(xs[xs.length - 1] + x)
    return xs
  })

  // Where each arrow runs from left to right. It goes down or up to the next
  // block, or out of its own block and back through a lane below or above it.
  // parse.js has checked that both ends are on the edge the arrow uses.
  const cellOf = new Map() // id -> { c: the cell, bi: its block }
  spec.blocks.forEach((b, bi) => {
    for (const row of b.rows) for (const c of row.cells) if (c.id) cellOf.set(c.id, { c, bi })
  })
  const span = ({ c, bi }) => ({ x: colX[bi][c.col], w: colX[bi][c.col + c.cols] - colX[bi][c.col] })
  const routes = spec.arrows.map((a) => {
    const fb = cellOf.get(a.from).bi
    const tb = cellOf.get(a.to).bi
    const via = a.via || (fb === tb ? "below" : tb > fb ? "down" : "up")
    const s = span(cellOf.get(a.from))
    const t = span(cellOf.get(a.to))
    let x0 = s.x + s.w / 2
    let x1 = t.x + t.w / 2
    const lw = textWidth(a.label, SMALL)
    let note
    if (via === "down" || via === "up") {
      // A straight line when the two columns overlap, an elbow otherwise.
      if (x1 > s.x + 6 && x1 < s.x + s.w - 6) x0 = x1
      else if (x0 > t.x + 6 && x0 < t.x + t.w - 6) x1 = x0
      note = { x: Math.max(x0, x1) + 10, anchor: "start", right: Math.max(x0, x1) + 10 + lw }
    } else {
      // Centred under or over the lane, but never past the left edge.
      const x = Math.max((x0 + x1) / 2, MARGIN + REGION_PAD / 2 + lw / 2)
      note = { x, anchor: "middle", right: x + lw / 2 }
    }
    return { ...a, fb, tb, via, x0, x1, note }
  })
  const lane = (bi, via) => {
    const rs = routes.filter((r) => r.fb === bi && r.tb === bi && r.via === via)
    return rs.length ? LANE + (rs.some((r) => r.label) ? 16 : 0) : 0
  }

  // A caption goes above the boxes, or below them when an arrow would cross
  // it there. If arrows cross it in both places, it stays above, to the right
  // of the arrows. The arrows that cross the top and bottom edge of a block:
  const edgeXs = spec.blocks.map(() => ({ top: [], bottom: [] }))
  for (const r of routes) {
    if (r.via === "down") edgeXs[r.fb].bottom.push(r.x0), edgeXs[r.tb].top.push(r.x1)
    if (r.via === "up") edgeXs[r.fb].top.push(r.x0), edgeXs[r.tb].bottom.push(r.x1)
  }
  const captions = spec.blocks.map((b, bi) => {
    const tag = b.region === "block" ? "" : b.region.toUpperCase()
    const w = tagWidth(tag) + (tag && b.label ? 12 : 0) + textWidth(b.label)
    if (!w) return { tag, w, x: left, top: false, bottom: false }
    const { top, bottom } = edgeXs[bi]
    const crosses = (xs) => xs.some((x) => x > left - 6 && x < left + w + 6)
    if (!crosses(top)) return { tag, w, x: left, top: true, bottom: false }
    if (!crosses(bottom)) return { tag, w, x: left, top: false, bottom: true }
    return { tag, w, x: Math.max(...top) + 12, top: true, bottom: false }
  })

  // Vertical placement.
  const frames = []
  let y = MARGIN
  spec.blocks.forEach((b, bi) => {
    const { top: captionTop, bottom: captionBottom } = captions[bi]
    const top = y
    y += b.region === "block" ? 0 : REGION_PAD
    if (captionTop) y += HEADER_H
    y += lane(bi, "above")
    const namesY = y
    if (b.names) y += NAME_H
    const gridTop = y
    const gridBottom = gridTop + b.rows.length * ROW_H
    y = gridBottom + (b.namesBelow ? NAME_H : 0) + lane(bi, "below")
    const captionY = y
    if (captionBottom) y += HEADER_H
    y += b.region === "block" ? 0 : REGION_PAD
    frames.push({ b, bi, top, bottom: y, namesY, gridTop, gridBottom, captionTop, captionBottom, captionY })
    y += BLOCK_GAP
  })
  const height = y - BLOCK_GAP + MARGIN

  // The width: the widest grid, caption or arrow label.
  let width = 0
  for (const f of frames) {
    width = Math.max(width, colX[f.bi][colX[f.bi].length - 1] + REGION_PAD + MARGIN)
    width = Math.max(width, captions[f.bi].x + captions[f.bi].w + REGION_PAD + MARGIN)
  }
  for (const r of routes) if (r.label) width = Math.max(width, r.note.right + MARGIN)

  // Region backgrounds go first, so that everything else is drawn on them.
  for (const f of frames) {
    if (f.b.region !== "block") {
      add("rect", {
        cls: `ml-region ml-${f.b.region}`,
        x: MARGIN, y: f.top, w: width - 2 * MARGIN, h: f.bottom - f.top, rx: 6,
      })
    }
    if (f.captionTop || f.captionBottom) {
      const cy = f.captionTop
        ? f.top + (f.b.region === "block" ? 0 : REGION_PAD) + HEADER_H / 2 - 2
        : f.captionY + HEADER_H / 2 + 2
      let { x, tag } = captions[f.bi]
      if (tag) {
        add("text", { cls: "ml-tag", x, y: cy, text: tag, anchor: "start" })
        x += tagWidth(tag) + 12
      }
      if (f.b.label) add("text", { cls: "ml-caption", x, y: cy, text: f.b.label, anchor: "start" })
    }
  }

  // Row labels, boxes and names.
  for (const f of frames) {
    const xs = colX[f.bi]
    f.b.rows.forEach((row, r) => {
      add("text", {
        cls: "ml-label", x: left, y: f.gridTop + r * ROW_H + ROW_H / 2, text: row.label, anchor: "start",
      })
      for (const c of row.cells) {
        const box = {
          x: xs[c.col], y: f.gridTop + c.row * ROW_H,
          w: xs[c.col + c.cols] - xs[c.col], h: c.rows * ROW_H, bi: f.bi,
        }
        add("rect", { cls: "ml-cell", ...box, rx: 0 })
        // A shaded cell gets a second, see-through rect on top of the plain
        // one, so that the shade looks the same on a stack or heap background.
        if (c.hl) add("rect", { cls: "ml-hl", ...box, rx: 0 })
        if (c.text) {
          add("text", { cls: "ml-text", x: box.x + box.w / 2, y: box.y + box.h / 2, text: c.text, anchor: "middle" })
        }
      }
    })
    // A name above the boxes has its bracket under it; a name below the
    // boxes has it over it, so that the bracket always faces the boxes.
    for (const [cells, below] of [[f.b.names, false], [f.b.namesBelow, true]]) {
      for (const c of cells || []) {
        if (!c.text) continue
        const x0 = xs[c.col] + 5
        const x1 = xs[Math.min(c.col + c.cols, xs.length - 1)] - 5
        const base = below ? f.gridBottom + 5 : f.namesY + NAME_H - 5
        const tick = below ? 5 : -5
        add("path", { cls: "ml-bracket", d: `M${x0} ${base + tick}V${base}H${x1}V${base + tick}` })
        add("text", { cls: "ml-name", x: (x0 + x1) / 2, y: below ? base + 11 : base - 11, text: c.text, anchor: "middle" })
      }
    }
  }

  // The outer edge of every block's grid, drawn once more over the cells, so
  // that a block reads as one piece of memory.
  for (const f of frames) {
    const xs = colX[f.bi]
    add("rect", {
      cls: "ml-outline", x: xs[0], y: f.gridTop, w: xs[xs.length - 1] - xs[0], h: f.gridBottom - f.gridTop, rx: 0,
    })
  }

  // Arrows. Each one leaves its cell's column at the edge of the grid and
  // enters the target cell's column at the edge of its grid.
  for (const r of routes) {
    const fs = frames[r.fb]
    const ft = frames[r.tb]
    const { x0, x1 } = r
    const topOf = (f) => f.gridTop - (f.b.names ? NAME_H : 0)
    const bottomOf = (f) => f.gridBottom + (f.b.namesBelow ? NAME_H : 0)
    let pts, dir, labelY
    if (r.via === "down" || r.via === "up") {
      const down = r.via === "down"
      const y0 = down ? bottomOf(fs) : topOf(fs)
      const y1 = down ? topOf(ft) : bottomOf(ft)
      const mid = (y0 + y1) / 2
      pts = x0 === x1 ? [[x0, y0], [x1, y1]] : [[x0, y0], [x0, mid], [x1, mid], [x1, y1]]
      dir = down ? "down" : "up"
      labelY = mid
    } else {
      const below = r.via === "below"
      const y0 = below ? bottomOf(fs) : topOf(fs)
      const lane = below ? y0 + LANE - 6 : y0 - LANE + 6
      pts = [[x0, y0], [x0, lane], [x1, lane], [x1, y0]]
      dir = below ? "up" : "down"
      labelY = below ? lane + 12 : lane - 10
    }
    const tip = pts[pts.length - 1]
    // The line stops inside the arrowhead, so that its end does not show.
    const end = [tip[0], tip[1] + (dir === "down" ? -6 : 6)]
    const d = elbow([...pts.slice(0, -1), end])
    add("path", { cls: "ml-arrow", d })
    add("circle", { cls: "ml-dot", cx: pts[0][0], cy: pts[0][1], r: 3 })
    add("polygon", { cls: "ml-head", points: head(tip, dir) })
    if (r.label) add("text", { cls: "ml-note", x: r.note.x, y: labelY, anchor: r.note.anchor, text: r.label })
  }
  // Screen readers hear the title, or without one, the block captions.
  const parts = spec.blocks
    .map((b) => [b.region === "block" ? "" : b.region, plain(b.label)].filter(Boolean).join(" "))
    .filter(Boolean)
  const label = plain(spec.title || "") || ["Memory layout", parts.join("; ")].filter(Boolean).join(": ")
  return scene(items, width, height, spec.title || "", label)
}

// What <MemoryLayout> draws: the shapes, the size, the title (which goes under
// the figure with its code in <code>) and the label for screen readers.
export function scene(items, width, height, title, label) {
  // One decimal is plenty, and it keeps the SVG short.
  const round = (v) => Math.round(v * 10) / 10
  for (const it of items) {
    for (const k of ["x", "y", "w", "h", "cx", "cy"]) if (typeof it[k] === "number") it[k] = round(it[k])
    for (const k of ["d", "points"]) if (it[k]) it[k] = it[k].replace(/-?\d+\.\d+/g, (n) => String(round(+n)))
  }
  return {
    width: Math.ceil(width), height: Math.ceil(height),
    title: plain(title), titleParts: segments(title), label, items,
  }
}

// An orthogonal path through the given points, with rounded corners. The
// last segment stops short by the arrowhead's length.
export function elbow(pts, radius = 6) {
  const out = [`M${pts[0][0]} ${pts[0][1]}`]
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i - 1]
    const [x, y] = pts[i]
    const [nx, ny] = pts[i + 1]
    const r = Math.min(radius, Math.abs(x - px + y - py) / 2, Math.abs(nx - x + ny - y) / 2)
    const ax = x - Math.sign(x - px) * r
    const ay = y - Math.sign(y - py) * r
    const bx = x + Math.sign(nx - x) * r
    const by = y + Math.sign(ny - y) * r
    out.push(`L${ax} ${ay}Q${x} ${y} ${bx} ${by}`)
  }
  const [lx, ly] = pts[pts.length - 1]
  out.push(`L${lx} ${ly}`)
  return out.join("")
}

export function head([x, y], dir, len = 8, half = 4) {
  const p =
    dir === "down" ? [[x, y], [x - half, y - len], [x + half, y - len]]
    : dir === "up" ? [[x, y], [x - half, y + len], [x + half, y + len]]
    : dir === "right" ? [[x, y], [x - len, y - half], [x - len, y + half]]
    : [[x, y], [x + len, y - half], [x + len, y + half]]
  return p.map((q) => q.join(",")).join(" ")
}

