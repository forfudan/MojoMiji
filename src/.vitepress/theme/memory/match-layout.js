// Works out where everything in a match diagram goes. The input is what
// match-parse.js returns; the output is the same kind of scene as layout.js
// makes for a memory diagram. The classes that start with `mt-` are for match
// diagrams only.
import { MARGIN, PAD_X, textWidth, plain, segments, scene } from "./layout.js"

const CELL_H = 28
const ROW_GAP = 10
const VALUE_GAP = 18 // below the first row, the value
const GROUP_GAP = 36
const NOTE_H = 16 // one more line under a label
const HEAD_H = 20
const MIN_COL = 46
const EMPTY_W = 14 // a pattern without cells, such as `case []`
const SIDE = 16 // between the label, the cells and the result
const INSET = 2 // between a cell and its column
const MARKS = { yes: "✓ ", no: "✗ ", skip: "", note: "" }

export function layoutMatch(spec) {
  const items = []
  const add = (kind, props) =>
    items.push(kind === "text" ? { kind, ...props, parts: segments(props.text) } : { kind, ...props })

  const rows = spec.groups.flatMap((g) => g.rows)
  const labelW = Math.max(0, ...rows.flatMap((r) => [textWidth(r.label), ...r.notes.map((n) => textWidth(n, 12))]))
  const left = MARGIN + (labelW ? labelW + SIDE : 0)
  const grids = spec.groups.map((g) => {
    // Single cells first, then the wide ones spread whatever they still need.
    const w = Array(g.width).fill(MIN_COL)
    const all = [...(g.heads ? g.heads.cells : []), ...g.rows.flatMap((r) => r.cells)]
    const need = (c) => textWidth(c.text) + 2 * PAD_X
    for (const c of all.filter((c) => c.cols === 1)) w[c.col] = Math.max(w[c.col], need(c))
    for (const c of all.filter((c) => c.cols > 1).sort((a, b) => a.cols - b.cols)) {
      const have = w.slice(c.col, c.col + c.cols).reduce((s, x) => s + x, 0)
      if (need(c) > have) for (let k = c.col; k < c.col + c.cols; k++) w[k] += (need(c) - have) / c.cols
    }
    const xs = [left]
    for (const x of w) xs.push(xs[xs.length - 1] + x)
    return xs
  })
  const resultX = Math.max(...grids.map((xs) => xs[xs.length - 1])) + SIDE
  const resultW = Math.max(0, ...rows.map((r) => textWidth(MARKS[r.verdict] + r.result, 12)))

  const width = resultW ? resultX + resultW + MARGIN : resultX - SIDE + MARGIN
  let y = MARGIN
  spec.groups.forEach((g, gi) => {
    const xs = grids[gi]
    if (gi) {
      // A dashed line between two groups, so that they do not look like one.
      add("path", { cls: "mt-split", d: `M0 ${y - ROW_GAP + GROUP_GAP / 2}H${width}` })
      y += GROUP_GAP - ROW_GAP
    }
    if (g.heads) {
      for (const c of g.heads.cells) {
        add("text", { cls: "ml-label", x: (xs[c.col] + xs[c.col + c.cols]) / 2, y: y + HEAD_H / 2 - 2, text: c.text, anchor: "middle" })
      }
      y += HEAD_H
    }
    // The guides run down from the edges of the value's cells. They are drawn
    // first, so that the cells cover them.
    const at = items.length
    let guideTop = 0
    let guideBottom = 0
    let noteBottom = 0
    g.rows.forEach((r, ri) => {
      const isValue = spec.guides && ri === 0 && !r.verdict
      const state = r.verdict && r.verdict !== "note" ? ` mt-${r.verdict}` : ""
      const mid = y + CELL_H / 2
      if (r.label) add("text", { cls: `${isValue ? "ml-name mt-value" : "ml-text"}${state}`, x: MARGIN, y: mid, text: r.label, anchor: "start" })
      r.notes.forEach((n, k) => add("text", { cls: "mt-note", x: MARGIN, y: mid + (k + 1) * NOTE_H, text: n, anchor: "start" }))
      if (!r.cells.length) add("rect", { cls: `mt-cell mt-dashed${state}`, x: xs[0] + INSET, y, w: EMPTY_W, h: CELL_H, rx: 3 })
      for (const c of r.cells) {
        if (!c.text && !c.look && !c.name) continue // a gap
        const x = xs[c.col] + INSET
        const w = xs[c.col + c.cols] - xs[c.col] - 2 * INSET
        // A cell has the color of its own result, or in a row that matches,
        // the color of the row.
        const own = c.look === "yes" || c.look === "no" ? c.look : ""
        const tone = c.look === "any" ? " mt-any" : own ? ` mt-${own}` : r.verdict === "yes" || r.verdict === "skip" ? state : ""
        const dashed = c.name ? " mt-dashed" : ""
        // The colors are see-through, so a plain cell goes under each one.
        if (tone) add("rect", { cls: "mt-under", x, y, w, h: CELL_H, rx: 3 })
        add("rect", { cls: `mt-cell${isValue ? " mt-value" : ""}${tone}${dashed}`, x, y, w, h: CELL_H, rx: 3 })
        if (c.text) add("text", { cls: `ml-text mt-text${tone}${dashed}`, x: x + w / 2, y: mid, text: c.text, anchor: "middle" })
      }
      if (r.verdict) {
        add("text", { cls: `mt-result${state || " mt-skip"}`, x: resultX, y: mid, text: MARKS[r.verdict] + r.result, anchor: "start" })
      }
      // Notes that reach below the cells push the next label down. Rows
      // without a label can stand beside the notes.
      noteBottom = Math.max(noteBottom, mid + r.notes.length * NOTE_H + 8)
      const next = g.rows[ri + 1]
      const h = Math.max(CELL_H, next && !next.label ? 0 : noteBottom - y)
      if (ri === 0) guideTop = y + CELL_H + 4
      guideBottom = y + CELL_H + 4
      y += h + (isValue && g.rows.length > 1 ? VALUE_GAP : ROW_GAP)
    })
    if (spec.guides && g.rows.length > 1) {
      const edges = new Set([0, ...g.rows[0].cells.map((c) => c.col + c.cols)])
      const lines = [...edges].map((k) => ({ kind: "path", cls: "mt-guide", d: `M${xs[k]} ${guideTop}V${guideBottom}` }))
      items.splice(at, 0, ...lines)
    }
  })
  const label = plain(spec.title) || rows.map((r) => plain([r.label, r.result].filter(Boolean).join(": "))).join("; ")
  return scene(items, width, y - ROW_GAP + MARGIN, spec.title, label)
}
