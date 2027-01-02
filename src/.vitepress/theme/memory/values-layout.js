// Works out where everything in a values diagram goes. The input is what
// values-parse.js returns; the output is the same kind of scene as layout.js
// makes for a memory diagram, a flat list of shapes in SVG coordinates, so
// that <MemoryLayout> draws both. Sizes, fonts and classes are shared with
// layout.js; the classes that start with `vl-` are for values diagrams only.
//
// The values go in layers. The [stack] or [names] values are the top layer.
// A heap value goes one layer below the longest chain of arrows that reaches
// it. In each layer the values are ordered by where their arrows come from,
// and put as close as they can be to straight under them. An arrow runs down
// from its cell, along a lane in the gap below the layer, and down into the
// top of its target. An arrow that skips a layer goes down through a gap
// between the values of that layer.
import {
  SMALL, ROW_H, NAME_H, PAD_X, MARGIN, REGION_PAD, HEADER_H,
  textWidth, tagWidth, plain, segments, elbow, head, scene,
} from "./layout.js"

const MIN_COL = 30
const DOT_ROOM = 12 // in a pointer cell with text, the dot sits right of the text
const CAP_H = 18 // a value's caption, above or below its box
const NODE_GAP = 28 // between two values of one layer
const BAND_GAP = 28 // between the stack band and the heap band
const MIN_GAP = 38 // between two heap layers
const LANE_STEP = 10 // between two lanes in a gap
const ENTRY_SP = 14 // between two arrowheads on one value
const CHANNEL_SP = 8 // between two arrows that pass down one gap

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))

export function layoutValues(spec) {
  const items = []
  const add = (kind, props) =>
    items.push(kind === "text" ? { kind, ...props, parts: segments(props.text) } : { kind, ...props })
  // The layout writes its positions on the values, so it works on copies:
  // the spec is drawn again in the browser and must stay as it was.
  const nodes = spec.nodes.map((n) => ({ ...n }))
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const sources = new Set(spec.arrows.map((a) => a.from))
  const ins = new Map(nodes.map((n) => [n.id, []]))
  const outs = new Map(nodes.map((n) => [n.id, []]))
  for (const a of spec.arrows) ins.get(a.toNode).push(a), outs.get(a.fromNode).push(a)

  // Sizes. A value takes up its box and its caption; `bx` is where the box
  // starts within that room, and `fw` is the width of the room.
  for (const n of nodes) {
    if (n.tag) {
      n.boxW = Math.max(MIN_COL, textWidth(n.caption, 14) + 2 * PAD_X)
      n.boxH = NAME_H
      n.cap = "none"
    } else {
      // Column widths as in layout.js: single cells first, then the wide
      // ones spread whatever they still need over their columns.
      const w = Array(n.width).fill(MIN_COL)
      const all = n.rows.flatMap((r) => r.cells)
      const need = (c) => (c.text ? textWidth(c.text) + 2 * PAD_X + (sources.has(c.id) ? DOT_ROOM : 0) : MIN_COL)
      for (const c of all.filter((c) => c.cols === 1)) w[c.col] = Math.max(w[c.col], need(c))
      for (const c of all.filter((c) => c.cols > 1).sort((a, b) => a.cols - b.cols)) {
        const have = w.slice(c.col, c.col + c.cols).reduce((s, x) => s + x, 0)
        if (need(c) > have) for (let k = c.col; k < c.col + c.cols; k++) w[k] += (need(c) - have) / c.cols
      }
      n.colX = [0]
      for (const x of w) n.colX.push(n.colX[n.colX.length - 1] + x)
      n.boxW = n.colX[n.colX.length - 1]
      n.boxH = n.rows.length * ROW_H
      n.capW = n.caption ? textWidth(n.caption) : 0
      // The caption goes where no arrow runs: above the box if nothing points
      // at the value, below it if nothing leaves it, otherwise above and to
      // the right of the arrowheads, or to the left of the box.
      const hasIn = ins.get(n.id).length > 0
      const hasOut = outs.get(n.id).length > 0
      const room = n.boxW - n.capW - 6 - firstCell(n)[1]
      n.cap = !n.caption ? "none"
        : !hasIn ? "above"
        : !hasOut ? "below"
        : room >= (ins.get(n.id).length - 1) * ENTRY_SP ? "above-right"
        : "left"
    }
    n.bx = n.cap === "left" ? n.capW + 8 : 0
    n.fw = n.cap === "left" ? n.bx + n.boxW : Math.max(n.boxW, n.cap === "none" ? 0 : n.capW)
    n.capAbove = n.cap === "above" || n.cap === "above-right" ? CAP_H : 0
    n.capBelow = n.cap === "below" ? CAP_H : 0
  }

  // Where an arrow may arrive, from x to x, measured from the left of the
  // target's room: over the cell it points at, or for a pointer to a whole
  // value, over the value's first cell, where the value starts. Many arrows
  // to one value get a wider range.
  const slot = (a) => {
    const n = byId.get(a.toNode)
    if (a.toCell) {
      const c = n.rows[0].cells.find((c) => c.id === a.toCell)
      const x0 = n.bx + n.colX[c.col]
      const w = n.colX[c.col + c.cols] - n.colX[c.col]
      const m = Math.min(10, w / 2)
      return [x0 + m, x0 + w - m]
    }
    const [lo, hi] = firstCell(n)
    const k = ins.get(n.id).filter((b) => !b.toCell).length
    return [n.bx + lo, n.bx + Math.min(n.boxW - lo, Math.max(hi, lo + (k - 1) * ENTRY_SP))]
  }

  // Layers: the longest chain of arrows from the top section.
  const top = nodes.filter((n) => n.region !== "heap")
  const layerOf = new Map()
  const visiting = new Set()
  const depth = (n) => {
    if (layerOf.has(n.id)) return layerOf.get(n.id)
    if (n.region !== "heap") return layerOf.set(n.id, 0), 0
    if (visiting.has(n.id)) {
      const a = ins.get(n.id).find((a) => visiting.has(a.fromNode))
      throw new Error(`values diagram, line ${a?.line ?? n.line}: this arrow goes back up to a value above it`)
    }
    visiting.add(n.id)
    const srcs = ins.get(n.id)
    const d = srcs.length ? Math.max(...srcs.map((a) => depth(byId.get(a.fromNode)) + 1)) : top.length ? 1 : 0
    visiting.delete(n.id)
    layerOf.set(n.id, d)
    return d
  }
  for (const n of nodes) n.layer = depth(n)
  const nLayers = Math.max(...nodes.map((n) => n.layer)) + 1
  const layers = Array.from({ length: nLayers }, (_, k) => nodes.filter((n) => n.layer === k))

  // Horizontal placement, layer by layer. A sweep down puts each value under
  // the arrows that come into it; a sweep up then moves the values above
  // towards where their arrows go; a last sweep down settles the layers
  // below again.
  const srcX = (a) => {
    const n = byId.get(a.fromNode)
    if (n.tag) return n.x + n.bx + n.boxW / 2
    const c = n.rows.flatMap((r) => r.cells).find((c) => c.id === a.from)
    return n.x + n.bx + dotX(n, c)
  }
  const placeLayer = (k, sweep) => {
    const layer = layers[k]
    if (sweep === "first" && k > 0) {
      const mean = (n) => {
        const xs = ins.get(n.id).map(srcX)
        return xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : Infinity
      }
      layer.sort((p, q) => mean(p) - mean(q))
    }
    // Where each value would like to be: where all its arrows run straight
    // down, if there is such a place, or else the middle of them.
    const want = layer.map((n) => {
      const ranges = sweep === "up"
        ? outs.get(n.id).map((a) => {
          const t = byId.get(a.toNode)
          const off = srcX(a) - n.x
          const [l, h] = slot(a)
          return [t.x + l - off, t.x + h - off]
        })
        : ins.get(n.id).map((a) => {
          const [l, h] = slot(a)
          return [srcX(a) - h, srcX(a) - l]
        })
      if (!ranges.length) return n.x ?? null
      const lo = Math.max(...ranges.map((r) => r[0]))
      const hi = Math.min(...ranges.map((r) => r[1]))
      if (lo <= hi) return sweep === "first" ? hi : clamp(n.x, lo, hi)
      return ranges.reduce((s, [l, h]) => s + (l + h) / 2, 0) / ranges.length
    })
    // Put them there, in order. Values that would overlap are joined into a
    // cluster, which goes where its members want to be on average.
    const clusters = []
    layer.forEach((n, i) => {
      const prev = clusters[clusters.length - 1]
      const d = want[i] ?? (prev ? prev.pos + prev.w + NODE_GAP : 0)
      let c = { members: [n], offs: [0], ds: [d], w: n.fw, pos: d }
      while (clusters.length && clusters[clusters.length - 1].pos + clusters[clusters.length - 1].w + NODE_GAP > c.pos) {
        const p = clusters.pop()
        const shift = p.w + NODE_GAP
        c = {
          members: [...p.members, ...c.members],
          offs: [...p.offs, ...c.offs.map((o) => o + shift)],
          ds: [...p.ds, ...c.ds],
          w: shift + c.w,
        }
        c.pos = c.ds.reduce((s, d, j) => s + d - c.offs[j], 0) / c.ds.length
      }
      clusters.push(c)
    })
    for (const c of clusters) c.members.forEach((n, j) => (n.x = c.pos + c.offs[j]))
  }
  for (let k = 0; k < nLayers; k++) placeLayer(k, "first")
  for (let k = nLayers - 2; k >= 0; k--) placeLayer(k, "up")
  for (let k = 1; k < nLayers; k++) placeLayer(k, "down")

  // Where each arrow arrives. Straight down if its source is over the range
  // where it may arrive, otherwise at the start of that range; arrows to the
  // same place are spread apart, in the order of their sources.
  const entry = new Map()
  const groups = new Map()
  for (const a of spec.arrows) {
    const key = a.toCell || a.toNode
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(a)
  }
  for (const as of groups.values()) {
    as.sort((p, q) => srcX(p) - srcX(q))
    const n = byId.get(as[0].toNode)
    const [lo, hi] = slot(as[0]).map((v) => v + n.x)
    const sp = as.length > 1 ? Math.min(ENTRY_SP, (hi - lo) / (as.length - 1)) : 0
    const e = as.map((a) => (srcX(a) >= lo && srcX(a) <= hi ? srcX(a) : lo))
    for (let i = 1; i < e.length; i++) e[i] = Math.max(e[i], e[i - 1] + sp)
    if (e[e.length - 1] > hi) e[e.length - 1] = hi
    for (let i = e.length - 2; i >= 0; i--) e[i] = Math.min(e[i], e[i + 1] - sp)
    as.forEach((a, i) => entry.set(a, e[i]))
  }

  // The x of each arrow in each layer it passes: at its source, in the gap
  // between two values of every layer it skips, and at its target. Arrows
  // that go down the same gap are spread apart.
  const channels = new Map() // "layer:x" -> [{ route, i }]
  const routes = spec.arrows.map((a) => {
    const route = { a, from: byId.get(a.fromNode), to: byId.get(a.toNode), xs: [srcX(a)], lanes: [] }
    const tx = entry.get(a)
    for (let k = route.from.layer + 1; k < route.to.layer; k++) {
      const ns = layers[k]
      const gaps = [ns[0].x - NODE_GAP / 2]
      for (let i = 0; i + 1 < ns.length; i++) gaps.push((ns[i].x + ns[i].fw + ns[i + 1].x) / 2)
      gaps.push(ns[ns.length - 1].x + ns[ns.length - 1].fw + NODE_GAP / 2)
      const px = route.xs[route.xs.length - 1]
      const cost = (g) => Math.abs(px - g) + Math.abs(g - tx)
      const best = gaps.reduce((b, g) => (cost(g) < cost(b) ? g : b))
      const key = `${k}:${best}`
      if (!channels.has(key)) channels.set(key, [])
      channels.get(key).push({ route, i: route.xs.length })
      route.xs.push(best)
    }
    route.xs.push(tx)
    return route
  })
  for (const use of channels.values()) {
    use.forEach(({ route, i }, j) => (route.xs[i] += (j - (use.length - 1) / 2) * CHANNEL_SP))
  }

  // Lanes. In each gap between two layers, the level runs of the arrows that
  // overlap go at different heights, ordered so that no run crosses the way
  // down of another one if that can be helped.
  const laneCount = Array(nLayers).fill(0)
  for (let g = 0; g + 1 < nLayers; g++) {
    const segs = []
    for (const r of routes) {
      const i = g - r.from.layer
      if (i < 0 || g >= r.to.layer) continue
      const xa = r.xs[i]
      const xb = r.xs[i + 1]
      if (Math.abs(xa - xb) < 0.5) continue
      segs.push({ r, i, xa, xb, lo: Math.min(xa, xb), hi: Math.max(xa, xb) })
    }
    const spans = (s, x) => x >= s.lo - 3 && x <= s.hi + 3
    const below = segs.map(() => new Set()) // i -> the runs that go below run i
    const reaches = (i, j, seen = new Set()) =>
      i === j || [...below[i]].some((k) => !seen.has(k) && (seen.add(k), reaches(k, j, seen)))
    segs.forEach((A, i) => {
      segs.forEach((B, j) => {
        if (j <= i || A.hi + 6 <= B.lo || B.hi + 6 <= A.lo) return
        // A run that comes down at x must be below every run over x, and a
        // run that goes down at x must be above it.
        let vote = 0 // > 0: B goes below A
        if (spans(B, A.xa) && !spans(B, A.xb)) vote++
        if (spans(B, A.xb) && !spans(B, A.xa)) vote--
        if (spans(A, B.xa) && !spans(A, B.xb)) vote--
        if (spans(A, B.xb) && !spans(A, B.xa)) vote++
        const [u, v] = vote >= 0 ? [i, j] : [j, i]
        if (!reaches(v, u)) below[u].add(v)
      })
    })
    const level = segs.map(() => 0)
    for (let pass = 0; pass < segs.length; pass++) {
      segs.forEach((_, i) => {
        for (const j of below[i]) level[j] = Math.max(level[j], level[i] + 1)
      })
    }
    segs.forEach((s, i) => (s.r.lanes[s.i] = level[i]))
    laneCount[g] = segs.length ? Math.max(...level) + 1 : 0
  }

  // Move everything right, so that the leftmost thing is at the margin.
  const left = MARGIN + REGION_PAD
  const dx = left - Math.min(...nodes.map((n) => n.x), ...routes.flatMap((r) => r.xs))
  for (const n of nodes) n.x += dx
  for (const r of routes) r.xs = r.xs.map((x) => x + dx)

  // The heap caption goes at the top of its band, or at the bottom if an
  // arrow from the top section would cross it.
  const caption = (sec) => {
    const tag = (sec.tag ?? sec.region).toUpperCase()
    return { tag, w: tagWidth(tag) + (sec.label ? 12 : 0) + textWidth(sec.label) }
  }
  const topSec = spec.sections.find((s) => s.region !== "heap")
  const heapSec = spec.sections.find((s) => s.region === "heap")
  const heapFirst = top.length ? 1 : 0 // the first layer of the heap band
  const heapCapTop = !heapSec || !routes
    .filter((r) => r.from.layer < heapFirst)
    .some((r) => r.xs[1] > left - 6 && r.xs[1] < left + caption(heapSec).w + 6)

  // Vertical placement: the bands, and in them the layers with the gaps for
  // the lanes between them.
  const laneY = []
  const bands = []
  let band = null
  let y = MARGIN
  for (let k = 0; k < nLayers; k++) {
    if (k === 0 || k === heapFirst) {
      const sec = k < heapFirst ? topSec : heapSec
      band = { sec, top: y, capTop: k < heapFirst || heapCapTop }
      bands.push(band)
      y += REGION_PAD + (band.capTop && sec ? HEADER_H : 0)
    }
    const boxTop = y + Math.max(...layers[k].map((n) => n.capAbove))
    y = boxTop
    for (const n of layers[k]) {
      n.y = boxTop
      y = Math.max(y, boxTop + n.boxH + n.capBelow)
    }
    if (k + 1 === nLayers) break
    if (k + 1 === heapFirst) {
      y += REGION_PAD
      band.bottom = y
    }
    const h = Math.max(k + 1 === heapFirst ? BAND_GAP : MIN_GAP, (laneCount[k] + 1) * LANE_STEP)
    const y0 = y
    laneY[k] = (i) => y0 + ((i + 1) * h) / (laneCount[k] + 1)
    y += h
  }
  if (!band.capTop && band.sec) y += HEADER_H - 4
  y += REGION_PAD
  band.bottom = y
  const height = y + MARGIN

  // The width: the widest layer, arrow, arrow label or band caption.
  let right = 0
  for (const n of nodes) right = Math.max(right, n.x + n.fw)
  for (const r of routes) {
    right = Math.max(right, ...r.xs)
    if (r.a.label) right = Math.max(right, r.xs[r.xs.length - 1] + 10 + textWidth(r.a.label, SMALL))
  }
  for (const b of bands) if (b.sec) right = Math.max(right, left + caption(b.sec).w)
  const width = right + REGION_PAD + MARGIN

  // Bands go first, so that everything else is drawn on them. The top band
  // looks like a stack block of a memory diagram, the heap band like a heap
  // block.
  for (const b of bands) {
    const region = b.sec?.region === "heap" ? "heap" : "stack"
    add("rect", { cls: `ml-region ml-${region}`, x: MARGIN, y: b.top, w: width - 2 * MARGIN, h: b.bottom - b.top, rx: 6 })
    if (!b.sec) continue
    const { tag } = caption(b.sec)
    const cy = b.capTop ? b.top + REGION_PAD + HEADER_H / 2 - 2 : b.bottom - REGION_PAD - HEADER_H / 2 + 4
    add("text", { cls: "ml-tag", x: left, y: cy, text: tag, anchor: "start" })
    if (b.sec.label) add("text", { cls: "ml-caption", x: left + tagWidth(tag) + 12, y: cy, text: b.sec.label, anchor: "start" })
  }

  // The values. A moved one gets `vl-moved` on all its shapes.
  for (const n of nodes) {
    const mv = n.moved ? " vl-moved" : ""
    const X = n.x + n.bx
    if (n.tag) {
      add("rect", { cls: `vl-tag${mv}`, x: X, y: n.y, w: n.boxW, h: n.boxH, rx: 5 })
      add("text", { cls: `ml-name${mv}`, x: X + n.boxW / 2, y: n.y + n.boxH / 2, text: n.caption, anchor: "middle" })
      continue
    }
    for (const row of n.rows) {
      for (const c of row.cells) {
        const box = { x: X + n.colX[c.col], y: n.y + c.row * ROW_H, w: n.colX[c.col + c.cols] - n.colX[c.col], h: c.rows * ROW_H }
        add("rect", { cls: `ml-cell${mv}`, ...box, rx: 0 })
        if (c.hl || n.hl) add("rect", { cls: "ml-hl", ...box, rx: 0 })
        if (c.text) {
          const room = sources.has(c.id) ? DOT_ROOM : 0
          add("text", { cls: `ml-text${mv}`, x: box.x + (box.w - room) / 2, y: box.y + box.h / 2, text: c.text, anchor: "middle" })
        }
      }
    }
    add("rect", { cls: `ml-outline${mv}`, x: X, y: n.y, w: n.boxW, h: n.boxH, rx: 0 })
    if (n.cap !== "none") {
      const cx = n.cap === "left" ? n.x : n.cap === "above-right" ? X + n.boxW - n.capW : X
      const cy = n.cap === "below" ? n.y + n.boxH + CAP_H / 2 + 1
        : n.cap === "left" ? n.y + ROW_H / 2
        : n.y - CAP_H / 2
      add("text", { cls: `ml-label${mv}`, x: cx, y: cy, text: n.caption, anchor: "start" })
    }
  }

  // The arrows, each from the middle of its cell (or the bottom of its name
  // tag) down to the top of its target. An arrow from a moved value is
  // dashed.
  for (const r of routes) {
    const n = r.from
    let sy
    if (n.tag) sy = n.y + n.boxH
    else {
      const c = n.rows.flatMap((row) => row.cells).find((c) => c.id === r.a.from)
      sy = n.y + c.row * ROW_H + (c.rows * ROW_H) / 2
    }
    const pts = [[r.xs[0], sy]]
    for (let g = n.layer; g < r.to.layer; g++) {
      const i = g - n.layer
      if (Math.abs(r.xs[i] - r.xs[i + 1]) < 0.5) continue
      const ly = laneY[g](r.lanes[i])
      pts.push([r.xs[i], ly], [r.xs[i + 1], ly])
    }
    const tip = [r.xs[r.xs.length - 1], r.to.y]
    pts.push(tip)
    const clean = pts.filter((p, i) => i === 0 || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1])
    // The line stops inside the arrowhead, so that its end does not show.
    const end = [tip[0], tip[1] - 6]
    const mv = n.moved ? " vl-moved" : ""
    add("path", { cls: `ml-arrow${mv}`, d: elbow([...clean.slice(0, -1), end]) })
    add("circle", { cls: `ml-dot${mv}`, cx: clean[0][0], cy: clean[0][1], r: 3 })
    add("polygon", { cls: `ml-head${mv}`, points: head(tip, "down") })
    if (r.a.label) {
      const prev = clean[clean.length - 2]
      add("text", { cls: "ml-note", x: tip[0] + 8, y: (prev[1] + tip[1]) / 2, anchor: "start", text: r.a.label })
    }
  }

  const label = plain(spec.title || "") || "Values and the pointers between them"
  return scene(items, width, height, spec.title || "", label)
}

// Where arrows to a whole value may land, from x to x within its box: over
// its first cell, or the middle of a name tag.
function firstCell(n) {
  if (n.tag) return [n.boxW / 2, n.boxW / 2]
  const c = n.rows[0].cells[0]
  const w = n.colX[c.col + c.cols]
  const m = Math.min(10, w / 2)
  return [m, w - m]
}

// The x of a pointer cell's dot within the box: the middle of an empty cell,
// or right of the text.
function dotX(n, c) {
  const x0 = n.colX[c.col]
  const w = n.colX[c.col + c.cols] - x0
  return c.text ? x0 + w - PAD_X : x0 + w / 2
}
