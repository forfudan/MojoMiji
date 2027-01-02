// Works out where everything in a timeline diagram goes. The input is what
// timeline-parse.js returns; the output is the same kind of scene as layout.js
// makes for a memory diagram. The classes that start with `tl-` are for
// timeline diagrams only.
import { MARGIN, textWidth, plain, segments, scene } from "./layout.js"

const ROW = 24
const HEAD_H = 26
const TITLE_H = 24
const GROUP_GAP = 32
const SIDE = 18 // between the code, the bars and the results
const BAR = 14
const MARKS = { yes: "✓ ", no: "✗ ", skip: "" }

// Diagonal stripes inside a box, for a variable that is hidden by another one.
export function stripes({ x, y, w, h }) {
  let d = ""
  for (let s = 5; s < w + h; s += 5) {
    d += `M${x + Math.min(s, w)} ${y + Math.max(0, s - w)}L${x + Math.max(0, s - h)} ${y + Math.min(s, h)}`
  }
  return d
}

export function layoutTimeline(spec) {
  const items = []
  const add = (kind, props) =>
    items.push(kind === "text" ? { kind, ...props, parts: segments(props.text) } : { kind, ...props })
  const rows = spec.groups.flatMap((g) => g.rows)
  const codeW = Math.max(...rows.map((r) => textWidth(r.code)), ...spec.groups.map((g) => textWidth(g.heading, 12)))
  // The bars of all parts stand in the same columns.
  const n = Math.max(...spec.groups.map((g) => g.names.length))
  const xs = [MARGIN + codeW + SIDE]
  for (let k = 0; k < n; k++) {
    xs.push(xs[k] + Math.max(40, ...spec.groups.map((g) => textWidth(g.names[k] ?? "") + 16)))
  }
  const resultX = xs[n] + SIDE / 2
  const resultW = Math.max(0, ...rows.map((r) => textWidth(MARKS[r.verdict] + r.result, 12)))
  const width = resultW ? resultX + resultW + MARGIN : xs[n] + MARGIN

  let y = MARGIN
  spec.groups.forEach((g, gi) => {
    if (gi) {
      // A dashed line between two programs, so that they do not look like one.
      add("path", { cls: "mt-split", d: `M0 ${y + GROUP_GAP / 2}H${width}` })
      y += GROUP_GAP
    }
    if (g.heading) {
      add("text", { cls: "tl-title", x: MARGIN, y: y + TITLE_H / 2, text: g.heading, anchor: "start" })
      y += TITLE_H
    }
    g.names.forEach((t, k) => add("text", { cls: "ml-name tl-name", x: (xs[k] + xs[k + 1]) / 2, y: y + HEAD_H / 2 - 2, text: t, anchor: "middle" }))
    y += HEAD_H
    const top = y
    // Every second line has a faint band, so that the eye finds its bars.
    g.rows.forEach((r, ri) => {
      if (ri % 2 === 0) add("rect", { cls: "tl-band", x: 0, y: top + ri * ROW, w: width, h: ROW, rx: 0 })
    })
    // In the first line of a bar, a dashed arrow goes from a reference to the
    // bar it refers to, and a solid one from the old owner to the new one. The
    // arrow has a gap at every bar that it passes.
    g.refs.forEach((ref, k) => {
      if (!ref) return
      const from = ref.gives ? ref.to : k
      const to = ref.gives ? k : ref.to
      const first = g.rows.findIndex((r) => r.states[k])
      if (first < 0) return
      const cy = top + first * ROW + ROW / 2
      const side = Math.sign(from - to)
      const x0 = (xs[from] + xs[from + 1]) / 2 - (side * BAR) / 2
      const x1 = (xs[to] + xs[to + 1]) / 2 + side * (BAR / 2 + 2)
      let d = `M${x0} ${cy}`
      for (let j = from - side; j !== to; j -= side) {
        if (!g.rows[first].states[j]) continue
        const mid = (xs[j] + xs[j + 1]) / 2
        const gap = side * (BAR / 2 + 5)
        d += `H${mid + gap}M${mid - gap} ${cy}`
      }
      add("path", { cls: ref.gives ? "tl-ref tl-gives" : "tl-ref", d: `${d}H${x1 + side * 5}` })
      add("path", { cls: "tl-refhead", d: `M${x1} ${cy}l${side * 7} -4v8z` })
    })
    g.names.forEach((_, k) => {
      const x = (xs[k] + xs[k + 1]) / 2 - BAR / 2
      for (let a = 0; a < g.rows.length; a++) {
        const s = g.rows[a].states[k]
        if (!s) continue
        let b = a
        while (b + 1 < g.rows.length && g.rows[b + 1].states[k] === s) b++
        // A gap of 3 px at a free end; two states in a row touch.
        const t = a > 0 && g.rows[a - 1].states[k] ? 0 : 3
        const u = b + 1 < g.rows.length && g.rows[b + 1].states[k] ? 0 : 3
        const box = { x, y: top + a * ROW + t, w: BAR, h: (b - a + 1) * ROW - t - u, rx: 3 }
        add("rect", { cls: "mt-under", ...box })
        if (s === "hidden") add("path", { cls: "tl-stripes", d: stripes(box) })
        add("rect", { cls: `tl-bar tl-${s}`, ...box })
        a = b
      }
    })
    g.rows.forEach((r, ri) => {
      const mid = top + ri * ROW + ROW / 2
      // SVG drops the spaces at the start of a text, so they move it instead.
      const indent = r.code.length - r.code.trimStart().length
      add("text", { cls: "ml-text", x: MARGIN + textWidth(" ".repeat(indent)), y: mid, text: r.code.trimStart(), anchor: "start" })
      if (r.verdict) {
        add("text", { cls: `mt-result mt-${r.verdict}`, x: resultX, y: mid, text: MARKS[r.verdict] + r.result, anchor: "start" })
      }
    })
    y = top + g.rows.length * ROW
  })
  const label = plain(spec.title) || "Timeline: " + spec.groups.map((g) => g.names.map(plain).join(", ")).join("; ")
  return scene(items, width, y + MARGIN, spec.title, label)
}
