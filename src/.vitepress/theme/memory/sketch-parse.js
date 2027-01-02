// Reads the text of a ```sketch block and turns it into a plain object that
// <MemoryLayout kind="sketch"> draws. Like parse.js, it runs at build time, so
// a mistake in a figure stops the build with a line number. The format is
// described at the top of markdown-it-memory.js.
//
// `firstLine` is the number of the block's first line in the Markdown file, so
// that every line number in an error message is a line of that file.

// The shapes, each with its count of numbers (a minimum, if it is negative),
// and whether a text may follow.
const SHAPES = {
  box: [4, true],
  tag: [2, true],
  name: [2, true],
  text: [2, true],
  line: [-4, false],
  arrow: [-4, false],
  arc: [5, false],
  circle: [3, false],
  dot: [2, false],
  ring: [2, false],
  diamond: [2, false],
  cross: [2, false],
  code: [3, false],
}
const STYLES = ["hl", "yes", "no", "gray", "thick", "dashed", "round", "hatched", "left", "middle", "end", "note", "bold", "plain"]

export function parseSketch(source, { firstLine = 1 } = {}) {
  const spec = { title: "", width: 0, height: 0, shapes: [] }
  let code = null
  source.split(/\r?\n/).forEach((raw, i) => {
    const fail = (msg) => {
      throw new Error(`sketch diagram, line ${firstLine + i}: ${msg}\n  ${raw.trim()}`)
    }
    // A line of code belongs to the `code` above it, and keeps its indentation.
    if (code && raw.startsWith("|")) return void code.lines.push(raw.slice(1).replace(/^ /, "").trimEnd())
    code = null
    const line = raw.trim()
    if (line === "" || line.startsWith("//")) return
    let m
    if ((m = line.match(/^title:\s*(.*)$/))) return void (spec.title = m[1])
    if ((m = line.match(/^size:\s*(\d+)\s+(\d+)$/))) return void ([spec.width, spec.height] = [+m[1], +m[2]])
    let [, kind, rest] = line.match(/^(\w+)\s*(.*)$/) ?? []
    if (!Object.hasOwn(SHAPES, kind ?? "")) fail(`expected title:, size: or a shape (${Object.keys(SHAPES).join(", ")})`)
    let styles = []
    if ((m = rest.match(/^(.*?)\s*\{((?:\s*\.\w+)+)\s*\}$/))) {
      rest = m[1]
      styles = m[2].trim().split(/\s+/).map((s) => s.slice(1))
      for (const s of styles) if (!STYLES.includes(s)) fail(`unknown style ".${s}" (use ${STYLES.join(", ")})`)
    }
    const [count, hasText] = SHAPES[kind]
    const numbers = []
    while ((count < 0 || numbers.length < count) && (m = rest.match(/^(-?\d+(?:\.\d+)?)(?:\s+|$)(.*)$/))) {
      numbers.push(+m[1])
      rest = m[2]
    }
    if (count < 0 ? numbers.length < -count || numbers.length % 2 : numbers.length !== count) fail(`${kind} needs ${Math.abs(count)} numbers${count < 0 ? " or more, in pairs" : ""}`)
    if (rest && !hasText) fail(`${kind} takes no text`)
    const shape = { kind, n: numbers, text: rest, styles }
    if (kind === "code") shape.lines = []
    if (kind === "code") code = shape
    spec.shapes.push(shape)
  })
  if (!spec.width || !spec.shapes.length) throw new Error(`sketch diagram, line ${firstLine}: a sketch needs size: and a shape`)
  return spec
}
