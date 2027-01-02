// Works out where everything in a rooms diagram goes. The input is what
// rooms-parse.js returns; the output is the same kind of scene as layout.js
// makes for a memory diagram.
import { MARGIN, textWidth, plain, segments, scene } from "./layout.js"

const W = 330 // one picture with its two rooms
const H = 138
const GAP = 16 // between two pictures
const TOP = 24 // the line of code above a picture
const STEP = TOP + H + 46
const BOX_W = 122
const BOX_H = 30
const WALL = 5
const CHAR = 6.5 // the width of a letter in Inconsolata, for the line under the changed part

export function layoutRooms(spec) {
  const items = []
  const add = (kind, props) => items.push({ kind, ...props })
  const text = (cls, x, y, t, anchor = "start") => add("text", { cls, x, y, text: t, anchor, parts: segments(t) })

  // A variable: with a value, it is a box with its name on a tag.
  const box = (v, x, y, gone) => {
    if (!v.value) {
      add("rect", { cls: gone ? "rm-gone" : "rm-alias", x, y, w: BOX_W, h: BOX_H, rx: 4 })
      return text(gone ? "ml-text rm-old" : "ml-text", x + BOX_W / 2, y + BOX_H / 2, v.name, "middle")
    }
    const tag = textWidth(v.name) + 14
    add("rect", { cls: "rm-tag", x: x + 6, y: y - 18, w: tag, h: 20, rx: 3 })
    add("rect", { cls: "mt-under", x, y, w: BOX_W, h: BOX_H, rx: 4 })
    add("rect", { cls: "tl-bar", x, y, w: BOX_W, h: BOX_H, rx: 4 })
    text("rm-name", x + 6 + tag / 2, y - 9, v.name, "middle")
    text("ml-text", x + BOX_W / 2, y + BOX_H / 2, v.value, "middle")
    if (v.mark) {
      const u = CHAR * (v.from + v.mark / 2 - v.value.length / 2)
      add("rect", { cls: "rm-mark", x: x + BOX_W / 2 + u - 5, y: y + BOX_H - 7, w: 10, h: 2, rx: 0 })
    }
  }
  const arrow = (cls, points, dir) => {
    const [x, y] = points[points.length - 1]
    add("path", { cls, d: "M" + points.map((p) => p.join(" ")).join("L") })
    add("path", { cls: "tl-refhead", d: `M${x} ${y}` + { left: "l8 -4v8z", right: "l-8 -4v8z", up: "l-4 8h8z" }[dir] })
  }

  spec.rooms.forEach((r, i) => {
    const x = MARGIN + (i % 2) * (W + GAP)
    const y = MARGIN + Math.floor(i / 2) * STEP
    const wall = x + W / 2
    const top = y + TOP
    text("rm-code", x, y + 9, r.def)
    text("rm-code", x + W, y + 9, r.call, "end")
    add("rect", { cls: "rm-room", x, y: top, w: W, h: H, rx: 3 })
    text("rm-note", x + 10, top + 14, "caller")
    text("rm-note", x + W - 10, top + 14, "function", "end")

    const by = top + 54 // the boxes
    const mid = by + BOX_H / 2
    const left = x + 14
    const right = x + W - 14 - BOX_W
    const seen = r.wall === "window" || r.wall === "opening"
    if (seen) {
      add("rect", { cls: "rm-wall", x: wall - WALL / 2, y: top, w: WALL, h: mid - 22 - top, rx: 0 })
      add("rect", { cls: "rm-wall", x: wall - WALL / 2, y: mid + 22, w: WALL, h: top + H - mid - 22, rx: 0 })
      if (r.wall === "window") add("rect", { cls: "rm-window", x: wall - 5, y: mid - 22, w: 10, h: 44, rx: 0 })
      text("rm-note", wall - 10, mid + 32, r.wall, "end")
      arrow("tl-ref", [[right, mid], [left + BOX_W + 3, mid]], "left")
      text("rm-text", right + BOX_W / 2, mid + 32, r.note, "middle")
    } else {
      add("rect", { cls: "rm-wall", x: wall - WALL / 2, y: top, w: WALL, h: H, rx: 0 })
      if (r.wall === "copy") {
        const cx = left + BOX_W / 2
        arrow("tl-ref tl-gives", [[cx, by + BOX_H], [cx, by + 62], [right + BOX_W / 2, by + 62], [right + BOX_W / 2, by + BOX_H + 3]], "up")
        text("rm-text", cx + 8, by + 48, r.note)
      } else {
        arrow("tl-ref tl-gives", [[left + BOX_W, mid], [right - 3, mid]], "right")
        text("rm-text", left + BOX_W / 2, mid + 32, r.note, "middle")
      }
    }
    box(r.caller, left, by, true)
    box(r.callee, right, by, false)
    text("rm-text", x, top + H + 15, r.after)
  })
  const n = spec.rooms.length
  const label = [plain(spec.title), ...spec.rooms.map((r) => `${r.def}, ${r.call}: ${plain(r.note)}, ${plain(r.after)}`)].filter(Boolean).join("; ")
  return scene(items, 2 * MARGIN + Math.min(n, 2) * (W + GAP) - GAP, MARGIN + Math.ceil(n / 2) * STEP - 14, spec.title, label)
}
