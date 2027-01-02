// Reads the text of a ```timeline block and turns it into a plain object that
// <MemoryLayout kind="timeline"> draws. Like parse.js, it runs at build time,
// so a mistake in a figure stops the build with a line number. The format is
// described at the top of markdown-it-memory.js.
//
// `firstLine` is the number of the block's first line in the Markdown file, so
// that every line number in an error message is a line of that file.
const VERDICTS = ["yes", "no", "skip"]
const STATES = { "": "", "#": "on", "=": "soft", "+": "use", ":": "off", "/": "hidden", "!": "bad" }

export function parseTimeline(source, { firstLine = 1 } = {}) {
  const spec = { title: "", groups: [] }
  let group = null

  source.split(/\r?\n/).forEach((raw, i) => {
    const ln = firstLine + i
    const fail = (msg) => {
      throw new Error(`timeline diagram, line ${ln}: ${msg}\n  ${raw.trim()}`)
    }
    if (raw.trim() === "") return
    let m
    if ((m = raw.match(/^title:\s*(.*?)\s*$/))) return void (spec.title = m[1])
    if (raw.trim() === "---") {
      if (!group?.rows.length) fail("--- must follow a line of code")
      group = null
      return
    }
    let body = raw
    let verdict = ""
    let result = ""
    if ((m = raw.match(/^(.*)=>\s*(\w+)\s*:\s*(.*?)\s*$/))) {
      if (!VERDICTS.includes(m[2])) fail(`unknown result "${m[2]}" (use yes, no or skip)`)
      ;[, body, verdict, result] = m
    }
    const parts = body.split(/(?<!\\)\|/).map((s) => s.replace(/\\\|/g, "|"))
    // The spaces before the code are kept: they are its indentation.
    const code = parts.shift().trimEnd()
    const cells = parts.map((s) => s.trim())
    if (cells[cells.length - 1] === "") cells.pop()
    if (!group) {
      // The first line of a group has a heading and the names of the bars.
      if (!cells.length) fail("expected a line with the names of the bars (heading | name | name ...)")
      const names = cells.map((c) => c.split(/->|<-/)[0].trim())
      const plain = (s) => s.replace(/`/g, "").trim()
      // `b -> a`: b refers to a. `b <- a`: a gives its value to b.
      const refs = cells.map((c) => {
        const to = c.split(/->|<-/)[1]
        if (to === undefined) return null
        const k = names.findIndex((n) => plain(n) === plain(to))
        if (k < 0) fail(`no bar with the name "${to.trim()}"`)
        return { to: k, gives: c.includes("<-") }
      })
      spec.groups.push((group = { heading: code.trim(), names, refs, rows: [] }))
      return
    }
    if (cells.length > group.names.length) fail(`there are only ${group.names.length} bars in this part`)
    const states = group.names.map((_, k) => {
      const c = cells[k] ?? ""
      if (!(c in STATES)) fail(`unknown mark "${c}" (use #, =, +, :, / or !)`)
      return STATES[c]
    })
    group.rows.push({ code, states, verdict, result, line: ln })
  })

  if (!spec.groups.length || spec.groups.some((g) => !g.rows.length)) {
    throw new Error(`timeline diagram, line ${firstLine}: the diagram, or a part of it after ---, has no lines of code`)
  }
  return spec
}
