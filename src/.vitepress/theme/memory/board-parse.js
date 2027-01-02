// Reads the text of a ```board block and turns it into a plain object that
// <MemoryLayout kind="board"> draws. Like parse.js, it runs at build time, so a
// mistake in a figure stops the build with a line number. The format is
// described at the top of markdown-it-memory.js.
export function parseBoard(source, { firstLine = 1 } = {}) {
  const spec = { title: "", labels: false, boards: [] }
  const fail = (i, msg, line) => {
    throw new Error(`board diagram, line ${firstLine + i}: ${msg}\n  ${line}`)
  }
  let board
  source.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim()
    if (line === "") return
    let m
    if ((m = line.match(/^title:\s*(.*)$/))) return void (spec.title = m[1])
    if ((m = line.match(/^labels:\s*(yes|no)$/))) return void (spec.labels = m[1] === "yes")
    if (line === "->") {
      if (!board) fail(i, "an arrow needs a board before it", line)
      return void (board.arrow = true)
    }
    if ((m = line.match(/^\[(.*)\]$/))) {
      board = { caption: m[1], rows: [] }
      return void spec.boards.push(board)
    }
    if (!board) fail(i, "expected title:, labels: or [caption]", line)
    const row = line.split(/\s+/).map((t) => {
      m = t.match(/^([.*XOxobw]?)(\d*)$/)
      if (!m) fail(i, `cannot read ${t}: use . X O x o * b w or a number`, line)
      const stone = { x: "black", o: "white" }[m[1].toLowerCase()] ?? ""
      const owner = { b: "black", w: "white" }[m[1]] ?? ""
      return { stone, owner, mark: "xo*".includes(m[1] || "-"), text: m[2] }
    })
    if (board.rows.length && board.rows[0].length !== row.length) fail(i, "every row needs the same number of points", line)
    board.rows.push(row)
  })
  if (!spec.boards.length || spec.boards.some((b) => b.rows.length < 2)) {
    throw new Error(`board diagram, line ${firstLine}: a board needs two rows or more`)
  }
  return spec
}
