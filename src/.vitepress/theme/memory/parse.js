// Reads the text of a ```memory block and turns it into a plain object that
// <MemoryLayout> draws. It runs at build time, inside the Markdown plugin, so
// a mistake in a diagram stops the build with a line number. The format is
// described at the top of markdown-it-memory.js.
//
// `firstLine` is the number of the block's first line in the Markdown file, so
// that every line number in an error message is a line of that file.
export function parseMemory(source, { firstLine = 1 } = {}) {
  const spec = { title: "", blocks: [], arrows: [] }
  let block = null
  const ids = new Map() // id -> { line, block index }

  source.split(/\r?\n/).forEach((raw, i) => {
    const ln = firstLine + i
    const fail = (msg) => {
      throw new Error(`memory diagram, line ${ln}: ${msg}\n  ${raw.trim()}`)
    }
    const line = stripComment(raw).trim()
    if (line === "") return

    let m
    if ((m = line.match(/^title:\s*(.*)$/))) {
      spec.title = m[1]
      return
    }

    if ((m = line.match(/^\[(stack|heap|memory|block)\]\s*(.*)$/))) {
      block = { region: m[1] === "memory" ? "stack" : m[1], tag: m[1], label: m[2], names: null, namesBelow: null, rows: [], line: ln }
      spec.blocks.push(block)
      return
    }

    if ((m = line.match(/^([\w-]+)\s*->\s*([\w-]+)(?:\s+via\s+(\w+))?(?:\s*:\s*(.*))?$/))) {
      if (m[3] && m[3] !== "below" && m[3] !== "above") fail(`via must be below or above`)
      spec.arrows.push({ from: m[1], to: m[2], via: m[3] || "", label: m[4] || "", line: ln })
      return
    }

    if (!/(^|[^\\])\|/.test(line)) {
      if ((m = line.match(/^\[(\w+)\]/))) fail(`unknown block kind [${m[1]}] (use [stack], [heap], [memory] or [block])`)
      fail("expected a row (label | cell | ...), a [block] or an arrow (a -> b)")
    }
    if (!block) {
      block = { region: "block", label: "", names: null, namesBelow: null, rows: [], line: ln }
      spec.blocks.push(block)
    }

    const parts = line.split(/(?<!\\)\|/).map((s) => s.trim().replace(/\\\|/g, "|"))
    // A bar at the end of the row, as in a Markdown table, adds no box.
    if (parts.length > 2 && parts[parts.length - 1] === "") parts.pop()
    const label = parts.shift()
    const cells = parts.map((text) => parseCell(text, fail))
    if (block.namesBelow) {
      fail(/^name\s*\|/.test(line) ? "a block can only have one name row below the boxes" : "the name row below the boxes must be the last row of its block")
    }
    if (label === "name") {
      // Before the boxes, the names go above them; after the boxes, below.
      const where = block.rows.length === 0 ? "names" : "namesBelow"
      if (block[where]) fail(`a block can only have one name row ${where === "names" ? "above" : "below"} the boxes`)
      if (cells.some((c) => c.id || c.rows > 1 || c.hl)) fail("a name cell takes cols=N only")
      block[where] = { cells, line: ln }
    } else {
      for (const c of cells) {
        if (!c.id) continue
        if (ids.has(c.id)) fail(`id #${c.id} is already used on line ${ids.get(c.id).line}`)
        ids.set(c.id, { line: ln, bi: spec.blocks.length - 1, cell: c })
      }
      block.rows.push({ label, cells, line: ln })
    }
  })

  if (spec.blocks.length === 0) throw new Error(`memory diagram, line ${firstLine}: the diagram has no boxes`)
  for (const b of spec.blocks) placeCells(b)
  for (const a of spec.arrows) checkArrow(a, ids, spec.blocks)
  for (const b of spec.blocks) {
    b.names = b.names?.cells || null
    b.namesBelow = b.namesBelow?.cells || null
  }
  return spec
}

// Drops a `//` comment: one at the start of the line, or after a space, and
// not between backticks. values-parse.js uses this too.
export function stripComment(line) {
  let code = false
  for (let i = 0; i < line.length; i++) {
    if (line[i] === "`") code = !code
    else if (!code && line.startsWith("//", i) && (i === 0 || /\s/.test(line[i - 1]))) return line.slice(0, i)
  }
  return line
}

// Options are the braces at the end of a cell. Braces that hold no option at
// all, as in `{1, 2}`, are text. values-parse.js uses this too.
export function parseCell(text, fail) {
  const cell = { text, cols: 1, rows: 1, id: "", hl: false }
  const m = text.match(/^(.*?)\s*\{([^{}]*)\}$/)
  if (!m) return cell
  const opts = m[2].trim().split(/\s+/).filter(Boolean)
  if (!opts.some((o) => /^[#.]|=/.test(o))) return cell
  cell.text = m[1]
  for (const opt of opts) {
    let o
    if ((o = opt.match(/^#([\w-]+)$/))) cell.id = o[1]
    else if ((o = opt.match(/^(cols|rows)=(\d+)$/)) && +o[2] >= 1) cell[o[1]] = +o[2]
    else if (opt === ".hl") cell.hl = true
    else fail(`unknown cell option "${opt}" (use #id, cols=N, rows=N or .hl; put text with braces in backticks)`)
  }
  return cell
}

// Gives every cell of a block its grid position (see placeGrid), and checks
// that the name rows fit over or under the boxes.
function placeCells(block) {
  if (block.rows.length === 0) {
    throw new Error(`memory diagram, line ${block.line}: this block has no row of boxes`)
  }
  const width = placeGrid(block.rows, (ln) => `memory diagram, line ${ln}`)
  for (const names of [block.names, block.namesBelow]) {
    if (!names) continue
    let c = 0
    for (const cell of names.cells) {
      cell.col = c
      c += cell.cols
    }
    if (c > width) {
      throw new Error(`memory diagram, line ${names.line}: the name row covers ${c} columns, the boxes only ${width}`)
    }
  }
  block.width = width
}

// Gives every cell its grid position, the way an HTML table does: a cell goes
// into the first column of its row that a taller cell above has not taken.
// Every row must then cover the same number of columns, which is returned.
// `where(line)` starts an error message, as in "memory diagram, line 12".
// values-parse.js uses this too.
export function placeGrid(rows, where) {
  const taken = []
  rows.forEach((row, r) => {
    let c = 0
    for (const cell of row.cells) {
      while (taken[r]?.[c]) c++
      cell.row = r
      cell.col = c
      for (let dr = 0; dr < cell.rows; dr++) {
        for (let dc = 0; dc < cell.cols; dc++) {
          const slot = (taken[r + dr] ||= [])
          if (slot[c + dc]) {
            throw new Error(`${where(row.line)}: cell "${cell.text}" overlaps a cell from a row above (check rows=N and cols=N)`)
          }
          slot[c + dc] = true
        }
      }
      c += cell.cols
    }
  })
  if (taken.length > rows.length) {
    throw new Error(`${where(rows[rows.length - 1].line)}: a cell above reaches below this last row (rows=N too big)`)
  }
  const width = Math.max(...taken.map((row) => row?.length || 0))
  rows.forEach((row, r) => {
    const filled = (taken[r] || []).filter(Boolean).length
    if (filled !== width) {
      const which = row.label ? `row "${row.label}"` : "this row"
      throw new Error(
        `${where(row.line)}: ${which} covers ${filled} column${filled === 1 ? "" : "s"}, the widest row covers ${width}`,
      )
    }
  })
  return width
}

// An arrow runs straight from the edge of one grid to the edge of the same
// grid or of the next one, so both ends must sit on that edge.
function checkArrow(a, ids, blocks) {
  const fail = (msg) => {
    throw new Error(`memory diagram, line ${a.line}: ${msg}`)
  }
  for (const end of [a.from, a.to]) if (!ids.has(end)) fail(`no cell has the id #${end}`)
  if (a.from === a.to) fail("an arrow needs two different cells")
  const from = ids.get(a.from)
  const to = ids.get(a.to)
  if (Math.abs(from.bi - to.bi) > 1) fail("an arrow can only go to the same block or the next one up or down")
  if (from.bi !== to.bi && a.via) fail("via below or via above is only for an arrow within one block")
  const onEdge = ({ cell, bi }, edge) =>
    edge === "top" ? cell.row === 0 : cell.row + cell.rows === blocks[bi].rows.length
  const via = a.via || (from.bi === to.bi ? "below" : to.bi > from.bi ? "down" : "up")
  const [fromEdge, toEdge] =
    via === "below" ? ["bottom", "bottom"]
    : via === "above" ? ["top", "top"]
    : via === "down" ? ["bottom", "top"]
    : ["top", "bottom"]
  if (!onEdge(from, fromEdge)) fail(`#${a.from} must be in the ${fromEdge} row of its block, where the arrow leaves`)
  if (!onEdge(to, toEdge)) fail(`#${a.to} must be in the ${toEdge} row of its block, where the arrow arrives`)
}
