// Memory diagrams for the Miji.
//
// A fenced block with the language `memory` is drawn as an SVG figure of boxes
// and arrows by <MemoryLayout> (MemoryLayout.vue). This plugin parses the block
// at build time (parse.js) and replaces the fence with the component; the
// layout is computed in layout.js. A mistake in a block stops the build with
// the file and the line. The languages `values`, `match`, `flow`,
// `timeline`, `bars`, `board`, `rooms` and `sketch` are for other kinds of
// figure, which are described further down.
//
// How to write a figure
// ---------------------
//
//   ```memory
//   title: List in memory
//
//   [stack] metadata of `me: List[UInt8]`
//   Field   | _storage {cols=2}   | _len {rows=2}
//   Part    | pointer             | capacity
//   Value   | 17ca81f8 {#ptr .hl} | 5        | 5
//
//   [heap] the elements
//   Element | 89 {#e0} | 117 | 104
//
//   ptr -> e0 : holds the address of the first element
//   ```
//
// - `title: ...` is the caption under the figure (optional).
// - `[stack] caption`, `[heap] caption` or `[block] caption` starts a block.
//   A stack block has a grey background, a heap block a tinted one, and a
//   plain block none. `[memory]` looks like a stack block, for the chapters
//   before the stack and the heap are explained. Blocks are stacked from top to bottom. The caption goes
//   above the boxes, or below them if an arrow would cross it there.
// - `Label | cell | cell ...` is a row of boxes. The label is drawn on the
//   left. The cells need not line up in the source; widths are computed. A
//   `|` at the end of a row is ignored, as in a Markdown table.
// - Options go in braces at the end of a cell: `cols=N` and `rows=N` (like
//   colspan and rowspan in HTML), `#id` (to point an arrow at it), and `.hl`
//   (shade the box). Braces with no option in them, as in `{1, 2}`, are text.
//   A blank cell is an empty box. Write `\|` for a bar.
// - Every row of a block must cover the same number of columns, and no two
//   cells may cover the same place.
// - `name | a | | | b {cols=8}` is a row of variable names. Written before
//   the rows of boxes, it goes above them, each name with a bracket under it;
//   written after them, as the last row of the block, it goes below them,
//   with the bracket over it. A block can have one of each. It takes `cols=N`
//   only, and may not be wider than the boxes.
// - `from -> to` draws an arrow between two cell ids. Add `via below` or
//   `via above` for an arrow within one block, and `: text` for a label.
//   Between two blocks the arrow goes down or up by itself. An arrow leaves
//   and enters at the edge of the grid, so its cells must be in the row on
//   that edge: the bottom row for `via below`, the top row for `via above`,
//   and for an arrow down, the bottom row of the upper block and the top row
//   of the lower one.
// - Text between backticks is drawn in the code colour. `//` at the start of
//   a line or after a space starts a comment, unless it is between backticks.
//
// What it cannot draw: blocks side by side, arrows that skip a block or must
// avoid boxes, text on more than one line, and links or Markdown in boxes. A
// `memory` block cannot be put in a `::: code-group`.
//
// How to write a values figure
// ----------------------------
//
// A values figure shows values as boxes of fields, and pointers as arrows from
// a field to the value it points at, without addresses or bytes. You say what
// is in each value and where the arrows go; the figure places the values.
//
//   ```values
//   title: after `var b = names^`, the list belongs to `b`
//
//   [stack]
//   names: List[String] {.moved}
//     pointer {#p} | capacity: 2 | length: 2
//   b: List[String]
//     pointer {#q} | capacity: 2 | length: 2
//
//   [heap] the elements
//   {#elems}
//     `"Ann"` | `"Bob"`
//
//   p -> elems
//   q -> elems : the same buffer
//   ```
//
// - `title: ...` is the caption under the figure (optional).
// - `[stack] caption` or `[names] caption` starts the top section, and
//   `[heap] caption` the heap section below it. A figure has at most one of
//   each. `[names]` is for the names of Python: write each name as a value
//   with no rows, and it is drawn as a small tag. `[text]` can stand in the
//   place of `[heap]`, for text that may be on the heap or in the program.
//   `[memory]` can stand in the place of `[stack]`, or of `[heap]` below
//   `[names]`, where the book has not explained these two words yet.
// - A line at column 0 is the caption line of a value, such as
//   `b: List[String]`. The caption goes above or below the box, or to its
//   left, wherever no arrow runs. Options go in braces at the end: `#id`,
//   `.moved` (a value that has been moved out of: it is greyed and dashed,
//   and so are its arrows) and `.hl` (shade all its fields). Without `#id`,
//   the value's id is the first name in its caption, here `b`. A line of
//   only `{#elems}` is a value with no caption.
// - The indented lines under a caption line are the rows of the value's box,
//   in the same syntax as the rows of a memory figure, but with no label:
//   `cell | cell ...`, with `cols=N`, `rows=N`, `#id` and `.hl`. Write field
//   names in full, as in the source code: pointer, length, capacity.
// - `from -> to` draws an arrow from a cell id, or from the id of a name tag,
//   to the id of a heap value or of a cell in its top row. A cell that an
//   arrow leaves must be in the bottom row of its value. Add `: text` for a
//   label next to the arrowhead.
// - The top section is the top layer. A heap value goes one layer below the
//   lowest value that points at it, and values that nothing points at go in
//   the first heap layer. An arrow that skips a layer goes down between the
//   values of that layer.
// - Comments and backticks work as in a memory figure.
//
// What it cannot draw: arrows that go up or sideways, such as a pointer back
// to a value above it or to another value of the same layer, pointers into
// the top section, arrows within one value, and values that are placed by
// hand. Like a memory figure, it cannot be put in a `::: code-group`.
//
// How to write a match figure
// ---------------------------
//
// A match figure shows a value as a row of cells, and below it the patterns,
// also as rows of cells, in the order in which they are tried. It can also
// show other things that line up with cells, such as slices.
//
//   ```match
//   title: `respond("add 3 4")`: the first pattern that fits is used
//
//   the value            | "add"        | "3"             | "4"
//   case []              |                                  => no: no cells
//   case ["greet", name] | "greet" {.no} | name {.name}     => no: two cells
//   case ["add", a, b]   | "add" | a = "3" {.name} | b = "4" {.name} => yes: match
//   case _               | anything {cols=3 .name}          => skip: not tried
//   ```
//
// - `title: ...` is the caption under the figure (optional).
// - `label | cell | cell ...` is a row. The first row is the value: its label
//   is bold, and dotted guides go down from the edges of its cells. Write
//   `guides: no` at the top for a figure without a value.
// - `=> yes: text`, `=> no: text` or `=> skip: text` at the end of a row is
//   its result: a check mark, a cross, or a row that was not tried (gray).
//   `=> note: text` is only a remark and does not change the row.
// - Options go in braces at the end of a cell: `cols=N`, `.name` (a dashed
//   cell, for a name that takes any value), `.any` (a faint cell, for a place
//   that is not compared), `.yes` and `.no` (the color of this cell only). In
//   a row that matches, the cells are green by themselves.
//   `.name` can stand together with a color.
// - A cell without text and options is a gap. A row with no cells is drawn as
//   an empty pattern. Write `\|` for a bar.
// - `name | title | urgent` as the first row is a row of names above the cells.
// - An indented line under a row is a small second line under its label. An
//   indented line that starts with `|` is a row without a label.
// - `---` starts a new group of rows with its own columns, below a dashed line.
//
// How to write a flow figure
// --------------------------
//
// A flow figure shows which part of a program runs after which.
//
//   ```flow
//   title: what runs when there is an error, and when there is none
//
//   `try` {#try}
//     call `divide()`
//   `except` {#except .no} | `else` {#else .yes}
//     handle the error     | use the value
//
//   try -> except {.no} : an error
//   try -> else {.yes} : no error
//   ```
//
// - A line at column 0 is a layer of boxes, from left to right, split with
//   `|`. Layers go from top to bottom. An empty place between two bars is a
//   gap. Options in braces: `#id`, `.yes` (green), `.no` (red), `.any` (faint).
//   Without `#id`, the id is the first name in the box.
// - The indented lines under a layer are more lines of text in its boxes.
// - `from -> to : text` draws an arrow with a label. It can take `{.yes}`,
//   `{.no}` or `{.any}` before the colon. Arrows go to the next layer, to the
//   next box of the same layer, or along the side of the figure: down on the
//   left to a later layer, up on the right to an earlier one.
//
// How to write a timeline figure
// ------------------------------
//
// A timeline figure shows for each line of a program which variables are
// alive, as bars beside the code.
//
//   ```timeline
//   title: `ptr` is used after the end of `a`
//
//   program                 | a | ptr
//   var a = "hello"         | # |
//   var ptr = Pointer(to=a) | # | #
//   var b = a^              |   | #
//   print(ptr[])            |   | !    => no: `a` is gone
//   ```
//
// - The first line has a title for this part, drawn above it (it can be
//   empty), and the names of the bars.
// - Every other line is a line of code, with its indentation, and one mark for
//   each bar: `#` alive, `=` the same in gray, for a second kind of bar, `!`
//   an error (red), or nothing. Marks at the end of a line can be left out.
// - For the scope of a name, there are three more marks: `+` the name can be
//   used (green), `:` the variable has no value yet (yellow, dashed), and `/`
//   another variable with the same name hides it (gray, striped).
// - In the line of names, `b -> a` draws a dashed arrow from `b` to `a`: `b`
//   refers to `a`. `b <- a` draws a solid arrow from `a` to `b`: `a` gives its
//   value to `b`. The arrow is in the first line of the bar of `b`.
// - `=> yes: text`, `=> no: text` or `=> skip: text` is a remark on the right.
// - `---` starts a second program with its own title, below a dashed line.
//   Write `\|` for a bar in the code.
//
// How to write a bars figure
// --------------------------
//
// A bars figure compares a few numbers, such as running times.
//
//   ```bars
//   title: the first 40 Fibonacci numbers
//   unit: s
//
//   Mojo   | 0.258
//   Python | 12.486
//   ```
//
// - `label | number` is a bar. The number is written at its end, with `unit`.
//
// How to write a board figure
// ---------------------------
//
// A board figure shows one or more boards of weiqi, side by side.
//
//   ```board
//   title: white takes a stone
//   labels: yes
//
//   [before]
//   . X O
//   X O *
//   . X O
//   ->
//   [after]
//   . X O
//   X . o
//   . X O
//   ```
//
// - `[caption]` starts a board. `->` after a board draws an arrow to the next.
// - `.` is an empty point, `X` a black and `O` a white stone. `*` marks an
//   empty point, `x` and `o` are stones with a mark. A number after any of
//   them is written on the point, e.g. `X2` or `.5`. `b` and `w` are empty
//   points that belong to black or white, with a small square.
// - `labels: yes` writes the letters and numbers of the points.
//
// How to write a rooms figure
// ---------------------------
//
// A rooms figure shows what a function can do with a variable of its caller.
// The caller and the function are two rooms with a wall between them.
//
//   ```rooms
//   title: with `mut`, the function can change the list
//
//   def f(mut numbers: List[Int]) | f(a)
//   opening | a = [1, 2, 3, _4_] | numbers | can read and change
//   afterwards, `a` is [1, 2, 3, 4]
//   ```
//
// - Every picture has three lines: the function and its call, what is in the
//   rooms, and a sentence below. There are two pictures in a row.
// - The second line starts with the wall: `window`, `opening`, `copy` or
//   `gives`. Then come the variable of the caller, the argument, and a note.
// - `name = value` is a box with a value, and `name` alone is an alias or a
//   variable that has no value any more. `_4_` underlines a change.
//
// How to write a sketch
// ---------------------
//
// A sketch is for a figure that no other kind can draw. You write the place of
// every shape, in pixels from the top left corner.
//
//   ```sketch
//   title: the name `a` moves to another object
//   size: 300 90
//
//   name 40 10 a
//   arrow 40 32 40 52
//   box 20 54 40 26 2 {.hl}
//   text 90 67 a new object {.note}
//   ```
//
// - `size: width height` is the size of the whole figure, at most 688 wide.
// - `box x y w h text`, `text x y text`, `tag x y text` (a variable of Mojo)
//   and `name x y text` (a name of Python); x is the middle of a tag or name.
// - `line x y x y ...` and `arrow x y x y ...` go from point to point, and
//   `arc x y x y h` is a curved arrow with its top h above the middle.
// - `circle x y r`, and the small marks `dot`, `ring`, `diamond`, `cross`, each
//   with `x y`.
// - `code x y step` is followed by lines of code that start with `|`. In them,
//   and in other texts, `{+new+}` is underlined in green and `[-old-]` is
//   struck out in red.
// - Styles go in braces at the end: `.hl`, `.yes`, `.no`, `.gray`, `.thick`,
//   `.dashed`; for a box also `.round`, `.hatched`, `.left`, `.bold`; for a
//   text `.middle`, `.end`, `.note`, `.bold`; for an arc `.plain` (no head).
// - `//` at the start of a line is a comment.
//
// This must be the first `md.use` in config.mts: the Miji's "miji-code-group"
// rule wraps every fence in a code group, and this rule has to take the
// figure fences away before that.
import fs from "node:fs"
import { parseMemory } from "./parse.js"
import { layout } from "./layout.js"
import { parseValues } from "./values-parse.js"
import { layoutValues } from "./values-layout.js"
import { parseMatch } from "./match-parse.js"
import { layoutMatch } from "./match-layout.js"
import { parseFlow } from "./flow-parse.js"
import { layoutFlow } from "./flow-layout.js"
import { parseTimeline } from "./timeline-parse.js"
import { layoutTimeline } from "./timeline-layout.js"
import { parseBars } from "./bars-parse.js"
import { layoutBars } from "./bars-layout.js"
import { parseBoard } from "./board-parse.js"
import { layoutBoard } from "./board-layout.js"
import { parseRooms } from "./rooms-parse.js"
import { layoutRooms } from "./rooms-layout.js"
import { parseSketch } from "./sketch-parse.js"
import { layoutSketch } from "./sketch-layout.js"

// The languages, each with its parser and its layout.
const kinds = {
  memory: { parse: parseMemory, layout },
  values: { parse: parseValues, layout: layoutValues },
  match: { parse: parseMatch, layout: layoutMatch },
  flow: { parse: parseFlow, layout: layoutFlow },
  timeline: { parse: parseTimeline, layout: layoutTimeline },
  bars: { parse: parseBars, layout: layoutBars },
  board: { parse: parseBoard, layout: layoutBoard },
  rooms: { parse: parseRooms, layout: layoutRooms },
  sketch: { parse: parseSketch, layout: layoutSketch },
}

const escapeAttr = (s) =>
  s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

// The lines before the Markdown that markdown-it sees, i.e. the frontmatter.
// VitePress strips it and puts the rest in env.content.
function linesBefore(env) {
  try {
    const raw = fs.readFileSync(env.realPath ?? env.path, "utf8")
    if (typeof env.content !== "string" || !raw.endsWith(env.content)) return 0
    return raw.slice(0, raw.length - env.content.length).split("\n").length - 1
  } catch {
    return 0
  }
}

export default function memoryPlugin(md, { component = "MemoryLayout" } = {}) {
  md.core.ruler.push("memory-layout", (state) => {
    let group = false
    let offset
    for (const token of state.tokens) {
      if (token.type === "container_code-group_open") group = true
      if (token.type === "container_code-group_close") group = false
      const lang = token.info.trim().split(/\s+/)[0]
      if (token.type !== "fence" || !Object.hasOwn(kinds, lang)) continue
      offset ??= linesBefore(state.env || {})
      // map[0] is the fence line, counted from 0.
      const firstLine = (token.map?.[0] ?? 0) + 2 + offset
      let spec
      try {
        if (group) throw new Error(`${lang} diagram, line ${firstLine - 1}: a ${lang} block cannot be inside a ::: code-group`)
        spec = kinds[lang].parse(token.content, { firstLine })
        kinds[lang].layout(spec) // so that a figure that cannot be drawn names its file here
      } catch (err) {
        const file = state.env?.relativePath || state.env?.path || "a Markdown file"
        err.message = `${file}: ${err.message}`
        throw err
      }
      token.type = "html_block"
      token.tag = ""
      const kind = lang === "memory" ? "" : ` kind="${lang}"`
      token.content = `<${component}${kind} spec="${escapeAttr(JSON.stringify(spec))}" />\n`
    }
  })
}
