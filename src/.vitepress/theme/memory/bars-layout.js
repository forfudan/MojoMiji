// Works out where everything in a bars diagram goes. The input is what
// bars-parse.js returns; the output is the same kind of scene as layout.js
// makes for a memory diagram.
import { MARGIN, textWidth, plain, segments, scene } from "./layout.js"

const ROW = 26
const BAR = 14
const FULL = 420 // the length of the longest bar
const SIDE = 10

export function layoutBars(spec) {
  const items = []
  const text = (cls, x, y, t, anchor) => items.push({ kind: "text", cls, x, y, text: t, anchor, parts: segments(t) })
  const max = Math.max(...spec.rows.map((r) => r.value))
  const x0 = MARGIN + Math.max(...spec.rows.map((r) => textWidth(r.label))) + SIDE
  const value = (r) => (spec.unit ? `${r.text} ${spec.unit}` : r.text)
  let width = 0
  spec.rows.forEach((r, i) => {
    const mid = MARGIN + i * ROW + ROW / 2
    const w = Math.max(2, (r.value / max) * FULL)
    text("ml-label", x0 - SIDE, mid, r.label, "end")
    items.push({ kind: "rect", cls: "br-bar", x: x0, y: mid - BAR / 2, w, h: BAR, rx: 2 })
    text("ml-text", x0 + w + SIDE, mid, value(r), "start")
    width = Math.max(width, x0 + w + SIDE + textWidth(value(r)) + MARGIN)
  })
  const label = [plain(spec.title), spec.rows.map((r) => `${plain(r.label)} ${value(r)}`).join(", ")].filter(Boolean).join(": ")
  return scene(items, width, 2 * MARGIN + spec.rows.length * ROW, spec.title, label)
}
