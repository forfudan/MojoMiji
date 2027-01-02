// Turns a figure of the page into a PNG with its caption and its source, for
// the buttons in MemoryLayout.vue. Runs in the browser only.
const PAD = 24
const SCALE = 3 // pixels for each CSS pixel, so that text stays sharp
const MIN_W = 600
const NS = "http://www.w3.org/2000/svg"
const STYLES = ["fill", "stroke", "stroke-width", "stroke-dasharray", "opacity", "font-family", "font-size", "font-style", "font-weight", "letter-spacing", "text-decoration-line"]

// A picture cannot load files, so the font has to be put into it.
let font
const fontFace = () =>
  (font ??= fetch("/fonts/Inconsolata-Variable.ttf")
    .then((r) => r.blob())
    .then((b) => new Promise((done) => {
      const reader = new FileReader()
      reader.onload = () => done(`@font-face{font-family:Inconsolata;font-weight:200 900;src:url(${reader.result})}`)
      reader.readAsDataURL(b)
    }))
    .catch(() => "")) // without it, the next font of the list is used

const make = (name, attrs, text) => {
  const el = document.createElementNS(NS, name)
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v)
  if (text !== undefined) el.textContent = text
  return el
}

// The words of a text in lines that are not wider than `width`. Each word has
// its font, because a caption can have code in it.
function wrap(words, width, ctx) {
  const lines = [[]]
  let x = 0
  for (const w of words) {
    ctx.font = w.font
    const len = ctx.measureText(w.text).width
    if (x + len > width && x > 0 && w.text.trim()) {
      lines.push([])
      x = 0
    }
    if (x === 0 && !w.text.trim()) continue
    lines[lines.length - 1].push({ ...w, x })
    x += len
    lines[lines.length - 1].width = x
  }
  return lines.filter((l) => l.length)
}

// Everything that depends on the page is read here, before the first await.
function draw(figure, source) {
  const svg = figure.querySelector("svg.memory-layout")
  const copy = svg.cloneNode(true)
  const from = [svg, ...svg.querySelectorAll("*")]
  ;[copy, ...copy.querySelectorAll("*")].forEach((el, i) => {
    const style = getComputedStyle(from[i])
    el.removeAttribute("class")
    el.removeAttribute("style")
    if (i && el.tagName !== "title") for (const s of STYLES) el.style.setProperty(s, style.getPropertyValue(s))
  })
  const page = getComputedStyle(document.documentElement)
  const color = (name) => page.getPropertyValue(name).trim()
  const w = +svg.getAttribute("width")
  const h = +svg.getAttribute("height")
  const inner = Math.max(w, MIN_W)
  const width = inner + 2 * PAD
  const base = getComputedStyle(document.body).fontFamily
  const mono = color("--vp-font-family-mono")

  const out = make("svg", { xmlns: NS })
  const bg = make("rect", { width: "100%", height: "100%", fill: color("--vp-c-bg") })
  out.append(bg)
  copy.setAttribute("x", (width - w) / 2)
  copy.setAttribute("y", PAD)
  out.append(copy)
  let y = PAD + h

  const ctx = document.createElement("canvas").getContext("2d")
  const caption = figure.querySelector("figcaption")
  const words = [...(caption?.childNodes ?? [])].flatMap((n) => {
    if (n.nodeType === Node.COMMENT_NODE) return [] // Vue leaves some behind
    const code = n.nodeName === "CODE"
    return (n.textContent.match(/\s+|\S+/g) ?? []).map((text) => ({ text, code, font: `14px ${code ? mono : base}` }))
  })
  if (words.length) {
    y += 8
    for (const line of wrap(words, inner, ctx)) {
      y += 22
      const x0 = (width - line.width) / 2
      for (const p of line) {
        out.append(make("text", { x: x0 + p.x, y, fill: color(p.code ? "--vp-c-brand-1" : "--vp-c-text-2"), style: `font:${p.font};white-space:pre` }, p.text))
      }
    }
  }
  y += 20
  out.append(make("path", { d: `M${PAD} ${y}H${width - PAD}`, stroke: color("--vp-c-divider") }))
  y += 20
  out.append(make("text", { x: PAD, y, fill: color("--vp-c-text-2"), style: `font:12px ${base}` }, source.title))
  out.append(make("text", { x: width - PAD, y, "text-anchor": "end", fill: color("--vp-c-text-2"), style: `font:12px ${base}` }, source.address))
  const height = y + 16
  for (const [k, v] of Object.entries({ width, height, viewBox: `0 0 ${width} ${height}` })) out.setAttribute(k, v)
  return { out, width, height }
}

export async function toPng(figure, source) {
  // The picture is always light, so that it fits on a slide or a sheet of paper.
  // The page has no time to show the change.
  const root = document.documentElement.classList
  const dark = root.contains("dark")
  root.remove("dark")
  let drawn
  try {
    drawn = draw(figure, source)
  } finally {
    if (dark) root.add("dark")
  }
  const { out, width, height } = drawn
  out.prepend(make("style", {}, await fontFace()))
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(out)], { type: "image/svg+xml" }))
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const canvas = document.createElement("canvas")
    canvas.width = Math.round(width * SCALE)
    canvas.height = Math.round(height * SCALE)
    const ctx = canvas.getContext("2d")
    // Safari may draw the first time before the font in the picture is ready.
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    await new Promise((next) => setTimeout(next, 100))
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    return await new Promise((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error("no picture"))), "image/png"))
  } finally {
    URL.revokeObjectURL(url)
  }
}
