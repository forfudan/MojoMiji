// Reads the text of a ```rooms block and turns it into a plain object that
// <MemoryLayout kind="rooms"> draws. Like parse.js, it runs at build time, so a
// mistake in a figure stops the build with a line number. The format is
// described at the top of markdown-it-memory.js.
//
// `firstLine` is the number of the block's first line in the Markdown file, so
// that every line number in an error message is a line of that file.
const WALLS = ["window", "opening", "copy", "gives"]

// `a = [1, 2, _3_]` is a variable with a value, `a` is only a name.
function variable(s) {
  const [, name, value = ""] = s.match(/^(\w+)(?:\s*=\s*(.*))?$/) ?? []
  if (!name) return null
  const [before, mark = ""] = value.split("_")
  return { name, value: value.replace(/_/g, ""), from: before.length, mark: mark.length }
}

export function parseRooms(source, { firstLine = 1 } = {}) {
  const spec = { title: "", rooms: [] }
  let lines = []
  source.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim()
    const fail = (msg) => {
      throw new Error(`rooms diagram, line ${firstLine + i}: ${msg}\n  ${line}`)
    }
    if (line === "") return
    const m = line.match(/^title:\s*(.*)$/)
    if (m) return void (spec.title = m[1])
    const cells = line.split("|").map((s) => s.trim())
    if (lines.length === 0) {
      if (cells.length !== 2) fail("expected the function and its call (def ... | call)")
      lines = cells
    } else if (lines.length === 2) {
      const [wall, left, right, note = ""] = cells
      if (!WALLS.includes(wall)) fail(`unknown wall "${wall}" (use ${WALLS.join(", ")})`)
      const caller = variable(left ?? "")
      const callee = variable(right ?? "")
      if (!caller || !callee) fail("expected: wall | variable of the caller | argument | note")
      lines.push({ wall, caller, callee, note })
    } else {
      const [def, call, room] = lines
      spec.rooms.push({ def, call, ...room, after: line })
      lines = []
    }
  })
  if (lines.length || !spec.rooms.length) {
    throw new Error(`rooms diagram, line ${firstLine}: every room needs three lines`)
  }
  return spec
}
