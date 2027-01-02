// Reads the text of a ```bars block and turns it into a plain object that
// <MemoryLayout kind="bars"> draws. Like parse.js, it runs at build time, so a
// mistake in a figure stops the build with a line number. The format is
// described at the top of markdown-it-memory.js.
//
// `firstLine` is the number of the block's first line in the Markdown file, so
// that every line number in an error message is a line of that file.
export function parseBars(source, { firstLine = 1 } = {}) {
  const spec = { title: "", unit: "", rows: [] }
  source.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim()
    if (line === "") return
    let m
    if ((m = line.match(/^(title|unit):\s*(.*)$/))) return void (spec[m[1]] = m[2])
    m = line.match(/^(.*?)\s*\|\s*(\d+(?:\.\d+)?)$/)
    if (!m) throw new Error(`bars diagram, line ${firstLine + i}: expected title:, unit: or a row (label | number)\n  ${line}`)
    // The number is kept as it is written, so that 0.30 does not become 0.3.
    spec.rows.push({ label: m[1], text: m[2], value: Number(m[2]) })
  })
  if (!spec.rows.some((r) => r.value > 0)) {
    throw new Error(`bars diagram, line ${firstLine}: the diagram has no row with a number above 0`)
  }
  return spec
}
