// Turns what sketch-parse.js returns into the same kind of scene as layout.js
// makes for a memory diagram. The places are written in the figure itself, so
// there is little to work out here.
import { textWidth, plain, segments, scene } from "./layout.js"
import { stripes } from "./timeline-layout.js"

const CHAR = 6.5 // the width of a letter in Inconsolata, for the indentation
const NAME_H = 22

// `{+new+}` and `[-old-]` in a line of code, as in a diff.
const diff = (s) =>
  s.split(/(\{\+.*?\+\}|\[-.*?-\])/).flatMap((t) =>
    t.startsWith("{+") && t.endsWith("+}") ? [{ text: t.slice(2, -2), cls: "sk-new" }]
    : t.startsWith("[-") && t.endsWith("-]") ? [{ text: t.slice(2, -2), cls: "sk-old" }]
    : segments(t).map((p) => (p.code ? { ...p, cls: "ml-code" } : p)))

export function layoutSketch(spec) {
  const items = []
  const add = (kind, props) => items.push({ kind, ...props })
  const text = (cls, x, y, t, anchor = "start", parts = diff(t)) => add("text", { cls, x, y, text: t, anchor, parts })

  // An arrowhead at the end of a line from p to q.
  const head = (cls, [px, py], [x, y], len = 8, half = 4) => {
    const d = Math.hypot(x - px, y - py) || 1
    const [ux, uy] = [(x - px) / d, (y - py) / d]
    const [bx, by] = [x - ux * len, y - uy * len]
    const at = (a, b) => `${a.toFixed(1)},${b.toFixed(1)}`
    add("polygon", { cls, points: [at(x, y), at(bx - uy * half, by + ux * half), at(bx + uy * half, by - ux * half)].join(" ") })
    return [bx, by]
  }

  for (const { kind, n, text: t, styles, lines } of spec.shapes) {
    const has = (s) => styles.includes(s)
    const marks = ["hl", "yes", "no", "gray", "thick", "dashed"].filter(has).map((s) => ` sk-${s}`).join("")
    const [x, y] = n
    if (kind === "box") {
      const [, , w, h] = n
      const box = { x, y, w, h, rx: has("round") ? Math.min(w, h) / 2 : 4 }
      add("rect", { cls: "mt-under", ...box })
      if (has("hatched")) add("path", { cls: "tl-stripes", d: stripes(box) })
      add("rect", { cls: `sk-box${marks}`, ...box })
      if (t) text(`ml-text${has("gray") ? " mt-skip" : ""}${has("bold") ? " ml-name" : ""}`, has("left") ? x + 10 : x + w / 2, y + h / 2, t, has("left") ? "start" : "middle")
    } else if (kind === "tag" || kind === "name") {
      // A dark tag is a variable of Mojo, a light one is a name of Python.
      const w = Math.max(28, textWidth(t) + 14)
      if (kind === "name") add("rect", { cls: "mt-under", x: x - w / 2, y, w, h: NAME_H, rx: NAME_H / 2 })
      add("rect", { cls: kind === "tag" ? "rm-tag" : `vl-tag${marks}`, x: x - w / 2, y, w, h: NAME_H, rx: kind === "tag" ? 3 : NAME_H / 2 })
      text(kind === "tag" ? "rm-name" : "ml-text", x, y + NAME_H / 2, t, "middle")
    } else if (kind === "text") {
      const cls = has("note") ? "sk-note" : has("bold") ? "tl-title" : "ml-text"
      text(`${cls}${has("gray") ? " mt-skip" : ""}${has("yes") ? " mt-result mt-yes" : ""}${has("no") ? " mt-result mt-no" : ""}`, x, y, t, has("end") ? "end" : has("middle") ? "middle" : "start")
    } else if (kind === "line" || kind === "arrow") {
      const p = []
      for (let i = 0; i < n.length; i += 2) p.push([n[i], n[i + 1]])
      if (kind === "arrow") p.push(head(`sk-head${marks}`, p[p.length - 2], p.pop()))
      add("path", { cls: `sk-line${marks}`, d: "M" + p.map((q) => q.join(" ")).join("L") })
    } else if (kind === "arc") {
      // A curve from one point to another; its top is h above the middle.
      const [, , x1, y1, h] = n
      const mx = (x + x1) / 2
      const my = (y + y1) / 2 - 2 * h
      let end = [x1, y1]
      if (!has("plain")) end = head(`sk-head${marks}`, [mx, my], end)
      add("path", { cls: `sk-line${marks}`, d: `M${x} ${y}Q${mx} ${my} ${end[0].toFixed(1)} ${end[1].toFixed(1)}` })
    } else if (kind === "circle") {
      add("circle", { cls: `sk-line${marks}`, cx: x, cy: y, r: n[2] })
    } else if (kind === "dot" || kind === "ring") {
      add("circle", { cls: `sk-${kind}${marks}`, cx: x, cy: y, r: 5 })
    } else if (kind === "diamond") {
      add("polygon", { cls: `sk-dot${marks}`, points: `${x},${y - 7} ${x + 7},${y} ${x},${y + 7} ${x - 7},${y}` })
    } else if (kind === "cross") {
      add("path", { cls: "sk-cross", d: `M${x - 5} ${y - 5}L${x + 5} ${y + 5}M${x + 5} ${y - 5}L${x - 5} ${y + 5}` })
    } else {
      lines.forEach((l, i) => {
        const code = l.trimStart()
        if (code) text("ml-text", x + (l.length - code.length) * CHAR, y + i * n[2], code)
      })
    }
  }
  const words = spec.shapes.flatMap((s) => [s.text, ...(s.lines ?? [])]).filter(Boolean).map((s) => plain(s).replace(/\{\+|\+\}|\[-|-\]/g, "").trim())
  return scene(items, spec.width, spec.height, spec.title, [plain(spec.title), words.join(", ")].filter(Boolean).join(": "))
}
