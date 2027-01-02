// Reads the text of a ```values block and turns it into a plain object that
// <MemoryLayout kind="values"> draws. Like parse.js, it runs at build time, so
// a mistake in a figure stops the build with a line number. The format is
// described at the top of markdown-it-memory.js.
//
// `firstLine` is the number of the block's first line in the Markdown file, so
// that every line number in an error message is a line of that file.
import { stripComment, parseCell, placeGrid } from "./parse.js"

export function parseValues(source, { firstLine = 1 } = {}) {
  const spec = { title: "", sections: [], nodes: [], arrows: [] }
  let section = null
  let node = null // the value whose rows are being read
  const ids = new Map() // id -> { line, node, cell (for a cell id) }
  let unnamed = 0

  source.split(/\r?\n/).forEach((raw, i) => {
    const ln = firstLine + i
    const fail = (msg) => {
      throw new Error(`values diagram, line ${ln}: ${msg}\n  ${raw.trim()}`)
    }
    const text = stripComment(raw)
    const line = text.trim()
    if (line === "") return
    let m

    // An indented line is a row of the value above it.
    if (/^\s/.test(text)) {
      if (!node) fail("an indented row must follow the caption line of a value")
      const parts = line.split(/(?<!\\)\|/).map((s) => s.trim().replace(/\\\|/g, "|"))
      // A bar at the end of the row, as in a Markdown table, adds no box.
      if (parts.length > 1 && parts[parts.length - 1] === "") parts.pop()
      const cells = parts.map((t) => parseCell(t, fail))
      for (const c of cells) {
        if (!c.id) continue
        if (ids.has(c.id)) fail(`id #${c.id} is already used on line ${ids.get(c.id).line}`)
        ids.set(c.id, { line: ln, node, cell: c })
      }
      node.rows.push({ cells, line: ln })
      return
    }
    node = null

    if ((m = line.match(/^title:\s*(.*)$/))) {
      spec.title = m[1]
      return
    }

    if ((m = line.match(/^\[(stack|names|heap|text|memory)\]\s*(.*)$/))) {
      // [text] is a heap section in every way but its tag.
      // [memory] is the lower section after [names], and the top one otherwise.
      const top = m[1] === "memory" ? !spec.sections.length : m[1] !== "heap" && m[1] !== "text"
      const twin = spec.sections.find((s) => (s.region !== "heap") === top)
      if (twin) fail(`there is already a ${top ? "[stack] or [names]" : "[heap]"} section, on line ${twin.line}`)
      section = { region: !top ? "heap" : m[1] === "memory" ? "stack" : m[1], tag: m[1], label: m[2], line: ln }
      spec.sections.push(section)
      return
    }
    if ((m = line.match(/^\[(\w+)\]/))) fail(`unknown section [${m[1]}] (use [stack], [names], [heap], [text] or [memory])`)

    if ((m = line.match(/^([\w-]+)\s*->\s*([\w-]+)(?:\s*:\s*(.*))?$/))) {
      spec.arrows.push({ from: m[1], to: m[2], label: m[3] || "", line: ln })
      return
    }

    // Anything else at column 0 is the caption line of a new value.
    if (!section) fail("a value must come after a [stack], [names] or [heap] line")
    node = { caption: line, id: "", moved: false, hl: false, rows: [], region: section.region, line: ln }
    const o = line.match(/^(.*?)\s*\{([^{}]*)\}$/)
    const opts = o ? o[2].trim().split(/\s+/).filter(Boolean) : []
    if (opts.some((x) => /^[#.]/.test(x))) {
      node.caption = o[1]
      for (const opt of opts) {
        let p
        if ((p = opt.match(/^#([\w-]+)$/))) node.id = p[1]
        else if (opt === ".moved") node.moved = true
        else if (opt === ".hl") node.hl = true
        else fail(`unknown value option "${opt}" (use #id, .moved or .hl)`)
      }
    }
    // Without an #id, a value is called by the first name in its caption.
    node.id ||= node.caption.replace(/`/g, "").match(/[A-Za-z_]\w*/)?.[0] || `_value${++unnamed}`
    if (ids.has(node.id)) fail(`id #${node.id} is already used on line ${ids.get(node.id).line}`)
    ids.set(node.id, { line: ln, node })
    spec.nodes.push(node)
  })

  if (spec.nodes.length === 0) throw new Error(`values diagram, line ${firstLine}: the diagram has no values`)
  for (const n of spec.nodes) {
    // A value with no rows is a name tag, such as a Python name.
    n.tag = n.rows.length === 0
    if (!n.tag) n.width = placeGrid(n.rows, (ln) => `values diagram, line ${ln}`)
  }
  for (const a of spec.arrows) checkArrow(a, ids)
  return spec
}

// An arrow leaves from a cell in the bottom row of a value, or from a name
// tag, and goes down into the top of a heap value: the value as a whole, or a
// cell in its top row. values-layout.js works out how far down.
function checkArrow(a, ids) {
  const fail = (msg) => {
    throw new Error(`values diagram, line ${a.line}: ${msg}`)
  }
  for (const end of [a.from, a.to]) if (!ids.has(end)) fail(`nothing has the id #${end}`)
  const from = ids.get(a.from)
  const to = ids.get(a.to)
  if (from.node === to.node) fail("an arrow must go to another value")
  if (!from.cell && !from.node.tag) fail(`#${a.from} is a value with rows; an arrow leaves from one of its cells`)
  if (from.cell && from.cell.row + from.cell.rows !== from.node.rows.length) {
    fail(`#${a.from} must be in the bottom row of its value, where the arrow leaves`)
  }
  if (to.cell && to.cell.row !== 0) fail(`#${a.to} must be in the top row of its value, where the arrow arrives`)
  if (to.node.region !== "heap") fail(`#${a.to} is not in the [heap] section; arrows can only point into it`)
  a.fromNode = from.node.id
  a.toNode = to.node.id
  a.toCell = to.cell ? a.to : ""
}
