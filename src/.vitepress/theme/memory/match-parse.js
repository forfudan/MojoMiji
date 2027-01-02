// Reads the text of a ```match block and turns it into a plain object that
// <MemoryLayout kind="match"> draws. Like parse.js, it runs at build time, so
// a mistake in a figure stops the build with a line number. The format is
// described at the top of markdown-it-memory.js.
//
// `firstLine` is the number of the block's first line in the Markdown file, so
// that every line number in an error message is a line of that file.
import { stripComment } from "./parse.js"

const VERDICTS = ["yes", "no", "skip", "note"]
const LOOKS = ["yes", "no", "any"]

export function parseMatch(source, { firstLine = 1 } = {}) {
  const spec = { title: "", guides: true, groups: [] }
  let group = null
  let row = null
  const newGroup = () => spec.groups.push((group = { heads: null, rows: [] }))

  source.split(/\r?\n/).forEach((raw, i) => {
    const ln = firstLine + i
    const fail = (msg) => {
      throw new Error(`match diagram, line ${ln}: ${msg}\n  ${raw.trim()}`)
    }
    const text = stripComment(raw)
    const line = text.trim()
    if (line === "") return
    let m

    // An indented line is a second line under the label of the row above it,
    // unless it starts with a bar: then it is a row without a label.
    if (/^\s/.test(text) && line[0] !== "|") {
      if (!row) fail("an indented line must follow a row")
      row.notes.push(line)
      return
    }
    row = null

    if ((m = line.match(/^title:\s*(.*)$/))) return void (spec.title = m[1])
    if ((m = line.match(/^guides:\s*(.*)$/))) {
      if (m[1] !== "no") fail("guides takes only `no`")
      spec.guides = false
      return
    }
    if (line === "---") {
      if (!group?.rows.length) fail("--- must follow a row")
      newGroup()
      return
    }

    // The result of the row comes after the last `=>`.
    let body = line
    let verdict = ""
    let result = ""
    if ((m = line.match(/^(.*)=>\s*(\w+)\s*(?::\s*(.*))?$/))) {
      if (!VERDICTS.includes(m[2])) fail(`unknown result "${m[2]}" (use yes, no, skip or note)`)
      body = m[1].trim()
      verdict = m[2]
      result = m[3] || ""
    }
    const parts = body.split(/(?<!\\)\|/).map((s) => s.trim().replace(/\\\|/g, "|"))
    if (parts.length < 2) fail("expected a row (label | cell | ...), ---, title: or guides: no")
    const label = parts.shift()
    // A bar at the end of the row, as in a Markdown table, adds no cell.
    if (parts[parts.length - 1] === "") parts.pop()
    let col = 0
    const cells = parts.map((t) => {
      const c = { text: t, cols: 1, look: "", name: false, col }
      const o = t.match(/^(.*?)\s*\{([^{}]*)\}$/)
      const opts = o ? o[2].trim().split(/\s+/).filter(Boolean) : []
      if (opts.some((x) => /^(\.|cols=)/.test(x))) {
        c.text = o[1]
        for (const opt of opts) {
          const n = opt.match(/^cols=([1-9]\d*)$/)
          if (n) c.cols = +n[1]
          else if (opt === ".name") c.name = true
          else if (opt[0] === "." && LOOKS.includes(opt.slice(1))) c.look = opt.slice(1)
          else fail(`unknown cell option "${opt}" (use cols=N, .yes, .no, .name or .any)`)
        }
      }
      col += c.cols
      return c
    })
    if (!group) newGroup()
    if (label === "name") {
      if (group.heads || group.rows.length) fail("the row of names must be the first row of its group")
      if (verdict || cells.some((c) => c.look || c.name)) fail("a row of names takes only cols=N")
      group.heads = { cells, line: ln }
      return
    }
    row = { label, notes: [], cells, verdict, result, line: ln }
    group.rows.push(row)
  })

  if (!spec.groups.length || spec.groups.some((g) => !g.rows.length)) {
    throw new Error(`match diagram, line ${firstLine}: the diagram, or a part of it after ---, has no rows`)
  }
  for (const g of spec.groups) {
    const all = g.heads ? [g.heads, ...g.rows] : g.rows
    g.width = Math.max(1, ...all.map((r) => r.cells.reduce((s, c) => s + c.cols, 0)))
  }
  return spec
}
