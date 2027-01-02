// Works out where everything in a board diagram goes. The input is what
// board-parse.js returns; the output is the same kind of scene as layout.js
// makes for a memory diagram.
import { MARGIN, textWidth, plain, segments, scene } from "./layout.js"

const STEP = 30 // between two lines of the board
const EDGE = 20 // between the outer line and the edge of the wood
const LABEL = 20 // for the letters and numbers
const GAP = 46 // between two boards
const LETTERS = "ABCDEFGHJKLMNOPQRST"

export function layoutBoard(spec) {
  const items = []
  const text = (cls, x, y, t, anchor = "middle") => items.push({ kind: "text", cls, x, y, text: t, anchor, parts: segments(t) })
  const line = (x1, y1, x2, y2) => items.push({ kind: "path", cls: "bd-line", d: `M${x1} ${y1}L${x2} ${y2}` })
  const side = spec.labels ? LABEL : 0
  const tall = Math.max(...spec.boards.map((b) => b.rows.length))
  let x = MARGIN
  let bottom = 0
  const label = []
  for (const b of spec.boards) {
    const rows = b.rows.length
    const cols = b.rows[0].length
    const wood = (cols - 1) * STEP + 2 * EDGE
    const column = Math.max(wood + side, textWidth(plain(b.caption)))
    const x0 = x + (column - wood - side) / 2 + side
    const y0 = MARGIN + ((tall - rows) * STEP) / 2
    items.push({ kind: "rect", cls: "bd-wood", x: x0, y: y0, w: wood, h: (rows - 1) * STEP + 2 * EDGE, rx: 3 })
    const px = (c) => x0 + EDGE + c * STEP
    const py = (r) => y0 + EDGE + r * STEP
    for (let r = 0; r < rows; r++) line(px(0), py(r), px(cols - 1), py(r))
    for (let c = 0; c < cols; c++) line(px(c), py(0), px(c), py(rows - 1))
    if (spec.labels) {
      for (let r = 0; r < rows; r++) text("ml-label", x0 - LABEL / 2, py(r), String(rows - r))
      for (let c = 0; c < cols; c++) text("ml-label", px(c), py(rows - 1) + EDGE + LABEL / 2, LETTERS[c])
    }
    b.rows.forEach((row, r) =>
      row.forEach((p, c) => {
        const circle = (cls, radius) => items.push({ kind: "circle", cls, cx: px(c), cy: py(r), r: radius })
        if (p.stone) circle(`bd-${p.stone}`, 13)
        else if (p.text) circle("bd-wood", 10)
        if (p.owner) items.push({ kind: "rect", cls: `bd-owner-${p.owner}`, x: px(c) - 5, y: py(r) - 5, w: 10, h: 10, rx: 0 })
        if (p.mark) circle(p.stone ? "bd-mark bd-ring" : "bd-mark", 5)
        if (p.text) text(`bd-number bd-on-${p.stone || "wood"}`, px(c), py(r) + 0.5, p.text)
      }),
    )
    const under = MARGIN + (tall - 1) * STEP + 2 * EDGE + (spec.labels ? LABEL : 0)
    if (b.caption) text("fl-note", x + column / 2, under + 14, b.caption)
    bottom = Math.max(bottom, under + (b.caption ? 26 : 0))
    x += column
    if (b.arrow) {
      const mid = MARGIN + ((tall - 1) * STEP) / 2 + EDGE
      items.push({ kind: "path", cls: "ml-arrow", d: `M${x + 8} ${mid}L${x + GAP - 14} ${mid}` })
      const tip = x + GAP - 8
      items.push({ kind: "polygon", cls: "ml-head", points: `${tip},${mid} ${tip - 9},${mid - 5} ${tip - 9},${mid + 5}` })
    }
    x += GAP
    const names = { black: "black", white: "white" }
    const stones = b.rows.flatMap((row, r) => row.map((p, c) => p.stone && `${names[p.stone]} ${LETTERS[c]}${rows - r}`)).filter(Boolean)
    label.push([plain(b.caption), stones.join(", ") || "empty board"].filter(Boolean).join(": "))
  }
  return scene(items, x - GAP + MARGIN, bottom + MARGIN, spec.title, [plain(spec.title), ...label].filter(Boolean).join(". "))
}
