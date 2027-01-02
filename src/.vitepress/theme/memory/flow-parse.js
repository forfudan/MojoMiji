// Reads the text of a ```flow block and turns it into a plain object that
// <MemoryLayout kind="flow"> draws. Like parse.js, it runs at build time, so a
// mistake in a figure stops the build with a line number. The format is
// described at the top of markdown-it-memory.js.
//
// `firstLine` is the number of the block's first line in the Markdown file, so
// that every line number in an error message is a line of that file.
import { stripComment } from "./parse.js"

const LOOKS = ["yes", "no", "any"]

export function parseFlow(source, { firstLine = 1 } = {}) {
  const spec = { title: "", layers: [], arrows: [] }
  const ids = new Map() // id -> { layer, col }
  let layer = null
  const split = (s) => s.split(/(?<!\\)\|/).map((p) => p.trim().replace(/\\\|/g, "|"))

  source.split(/\r?\n/).forEach((raw, i) => {
    const ln = firstLine + i
    const fail = (msg) => {
      throw new Error(`flow diagram, line ${ln}: ${msg}\n  ${raw.trim()}`)
    }
    const text = stripComment(raw)
    const line = text.trim()
    if (line === "") return
    let m

    // An indented line is one more line of text in the boxes above it.
    if (/^\s/.test(text)) {
      if (!layer) fail("an indented line must follow a line of boxes")
      const parts = split(line)
      if (parts.length > layer.length) fail(`there are only ${layer.length} boxes above this line`)
      parts.forEach((p, k) => p && layer[k].lines.push(p))
      return
    }
    layer = null
    if ((m = line.match(/^title:\s*(.*)$/))) return void (spec.title = m[1])
    if ((m = line.match(/^([\w-]+)\s*->\s*([\w-]+)(?:\s*\{\.(\w+)\})?(?:\s*:\s*(.*))?$/))) {
      if (m[3] && !LOOKS.includes(m[3])) fail(`unknown arrow option ".${m[3]}" (use .yes, .no or .any)`)
      spec.arrows.push({ from: m[1], to: m[2], look: m[3] || "", label: m[4] || "", line: ln })
      return
    }
    layer = split(line).map((t, col) => {
      const box = { id: "", look: "", head: t, lines: [] }
      const o = t.match(/^(.*?)\s*\{([^{}]*)\}$/)
      const opts = o ? o[2].trim().split(/\s+/).filter(Boolean) : []
      if (opts.some((x) => /^[#.]/.test(x))) {
        box.head = o[1]
        for (const opt of opts) {
          const d = opt.match(/^#([\w-]+)$/)
          if (d) box.id = d[1]
          else if (opt[0] === "." && LOOKS.includes(opt.slice(1))) box.look = opt.slice(1)
          else fail(`unknown box option "${opt}" (use #id, .yes, .no or .any)`)
        }
      }
      // Without an #id, a box is called by the first name in its text.
      box.id ||= box.head.replace(/`/g, "").match(/[A-Za-z_]\w*/)?.[0] || ""
      if (!box.head) return null // an empty place, which moves the others
      if (!box.id) fail("a box without a name in it needs an #id")
      if (ids.has(box.id)) fail(`there are two boxes with the id #${box.id}`)
      ids.set(box.id, { layer: spec.layers.length, col })
      return box
    })
    layer = layer.map((b) => b || { id: "", empty: true, head: "", look: "", lines: [] })
    spec.layers.push(layer)
  })

  if (!spec.layers.length) throw new Error(`flow diagram, line ${firstLine}: the diagram has no boxes`)
  for (const a of spec.arrows) {
    const fail = (msg) => {
      throw new Error(`flow diagram, line ${a.line}: ${msg}`)
    }
    for (const end of [a.from, a.to]) if (!ids.has(end)) fail(`no box has the id #${end}`)
    const f = ids.get(a.from)
    const t = ids.get(a.to)
    a.f = f
    a.t = t
    if (f.layer === t.layer) {
      if (Math.abs(f.col - t.col) !== 1) fail("an arrow within a layer can only go to the next box")
    }
  }
  return spec
}
