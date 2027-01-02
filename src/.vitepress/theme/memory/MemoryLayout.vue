<script setup>
// Draws a memory diagram: rows of boxes in stack and heap blocks, and arrows
// from a pointer's box to the box it points at. The Markdown plugin hands it
// the parsed ```memory block as JSON; it can also be given an object directly:
//   <MemoryLayout :spec="{ blocks: [...], arrows: [...] }" />
// With kind="values" it draws a parsed ```values block instead: values as
// boxes of fields, placed by values-layout.js, and the pointers between them.
// With kind="match" it draws a parsed ```match block: a value and the patterns
// that are tried on it, as rows of cells, placed by match-layout.js.
// With kind="flow" it draws a parsed ```flow block: boxes in layers, with
// arrows for the order in which they run, placed by flow-layout.js.
// With kind="timeline" it draws a parsed ```timeline block: the lines of a
// program with a bar for each variable, placed by timeline-layout.js.
// With kind="bars" it draws a parsed ```bars block: numbers as bars, placed by
// bars-layout.js.
// With kind="board" it draws a parsed ```board block: boards of weiqi, placed
// by board-layout.js.
// With kind="rooms" it draws a parsed ```rooms block: a caller and a function
// with a wall between them, placed by rooms-layout.js.
// The layout is worked out here, during server rendering, so the SVG is in the
// HTML and the page does not move when the script loads.
import { computed } from "vue"
import { layout } from "./layout.js"
import { layoutValues } from "./values-layout.js"
import { layoutMatch } from "./match-layout.js"
import { layoutFlow } from "./flow-layout.js"
import { layoutTimeline } from "./timeline-layout.js"
import { layoutBars } from "./bars-layout.js"
import { layoutBoard } from "./board-layout.js"
import { layoutRooms } from "./rooms-layout.js"

const layouts = {
  memory: layout,
  values: layoutValues,
  match: layoutMatch,
  flow: layoutFlow,
  timeline: layoutTimeline,
  bars: layoutBars,
  board: layoutBoard,
  rooms: layoutRooms,
}

const props = defineProps({
  spec: { type: [Object, String], required: true },
  kind: { type: String, default: "memory", validator: (k) => ["memory", "values", "match", "flow", "timeline", "bars", "board", "rooms"].includes(k) },
})

const scene = computed(() => {
  const spec = typeof props.spec === "string" ? JSON.parse(props.spec) : props.spec
  return layouts[props.kind](spec)
})

// On a narrow screen the SVG shrinks with the column, but not below three
// quarters of its size; past that the figure scrolls sideways, the way a wide
// code block does, so that the text in the boxes stays readable.
const minWidth = computed(() => `${Math.round(scene.value.width * 0.75)}px`)
</script>

<template>
  <figure class="memory-figure">
    <div class="memory-scroll">
      <svg
        class="memory-layout"
        xmlns="http://www.w3.org/2000/svg"
        :viewBox="`0 0 ${scene.width} ${scene.height}`"
        :width="scene.width"
        :height="scene.height"
        :style="{ minWidth }"
        role="img"
        :aria-label="scene.label"
      >
        <title v-if="scene.title">{{ scene.title }}</title>
        <template v-for="(it, i) in scene.items" :key="i">
          <rect
            v-if="it.kind === 'rect'"
            :class="it.cls" :x="it.x" :y="it.y" :width="it.w" :height="it.h" :rx="it.rx"
          />
          <text
            v-else-if="it.kind === 'text'"
            :class="it.cls" :x="it.x" :y="it.y" :text-anchor="it.anchor" dominant-baseline="central"
          ><template v-if="it.parts.some((p) => p.code)"
            ><template v-for="(p, j) in it.parts" :key="j"
              ><tspan v-if="p.code" class="ml-code">{{ p.text }}</tspan
              ><tspan v-else>{{ p.text }}</tspan></template
          ></template><template v-else>{{ it.text }}</template></text>
          <path v-else-if="it.kind === 'path'" :class="it.cls" :d="it.d" />
          <circle v-else-if="it.kind === 'circle'" :class="it.cls" :cx="it.cx" :cy="it.cy" :r="it.r" />
          <polygon v-else-if="it.kind === 'polygon'" :class="it.cls" :points="it.points" />
        </template>
      </svg>
    </div>
    <figcaption v-if="scene.title"
      ><template v-for="(p, j) in scene.titleParts" :key="j"
        ><code v-if="p.code">{{ p.text }}</code><template v-else>{{ p.text }}</template></template
    ></figcaption>
  </figure>
</template>

<style>
/* Every colour is a VitePress variable, so the diagram follows the light and
   dark themes by itself. Colours are set here, not as SVG attributes, because
   fill="var(--x)" does not work in every browser. */
.memory-figure {
  margin: 16px 0;
}
.memory-scroll {
  overflow-x: auto;
}
.memory-layout {
  display: block;
  max-width: 100%;
  height: auto;
  margin: 0 auto;
}
.memory-figure figcaption {
  margin-top: 6px;
  text-align: center;
  font-size: 14px;
  color: var(--vp-c-text-2);
}
.memory-layout text {
  font-family: var(--vp-font-family-mono);
  font-size: 13px;
  fill: var(--vp-c-text-1);
}
.memory-layout .ml-region {
  stroke: var(--vp-c-divider);
  stroke-width: 1;
}
.memory-layout .ml-stack {
  fill: var(--vp-c-default-soft);
}
.memory-layout .ml-heap {
  fill: var(--vp-c-brand-soft);
}
.memory-layout .ml-cell {
  fill: var(--vp-c-bg);
  stroke: var(--vp-c-text-3);
  stroke-width: 1;
}
.memory-layout .ml-hl {
  fill: var(--vp-c-brand-soft);
}
.memory-layout .ml-outline {
  fill: none;
  stroke: var(--vp-c-text-1);
  stroke-width: 1.5;
}
.memory-layout .ml-label {
  fill: var(--vp-c-text-2);
}
.memory-layout .ml-tag {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  fill: var(--vp-c-text-2);
}
.memory-layout .ml-name {
  font-size: 14px;
  font-weight: 700;
}
.memory-layout .ml-bracket {
  fill: none;
  stroke: var(--vp-c-text-2);
  stroke-width: 1;
}
.memory-layout .ml-arrow {
  fill: none;
  stroke: var(--vp-c-brand-1);
  stroke-width: 1.5;
}
.memory-layout .ml-code {
  font-family: var(--vp-font-family-mono);
  fill: var(--vp-c-brand-1);
}
.memory-layout .ml-head,
.memory-layout .ml-dot {
  fill: var(--vp-c-brand-1);
}
.memory-layout .ml-note {
  font-family: var(--vp-font-family-base);
  font-size: 11px;
  font-style: italic;
  fill: var(--vp-c-text-2);
}
/* Only in values diagrams: a name tag, such as a Python name, and a value
   that has been moved out of, which is greyed and dashed with its arrows. */
.memory-layout .vl-tag {
  fill: var(--vp-c-bg);
  stroke: var(--vp-c-text-1);
  stroke-width: 1.5;
}
.memory-layout text.vl-moved,
.memory-layout .vl-moved tspan {
  fill: var(--vp-c-text-3);
}
.memory-layout .ml-outline.vl-moved,
.memory-layout .vl-tag.vl-moved {
  stroke: var(--vp-c-text-3);
  stroke-dasharray: 5 3;
}
.memory-layout .ml-cell.vl-moved {
  stroke: var(--vp-c-divider);
}
.memory-layout .ml-arrow.vl-moved {
  stroke-dasharray: 5 4;
  opacity: 0.6;
}
.memory-layout .ml-dot.vl-moved,
.memory-layout .ml-head.vl-moved {
  opacity: 0.6;
}
/* Only in match diagrams. Green is a match, red is not, grey was not tried;
   the results say the same in words. */
.memory-layout .mt-cell {
  fill: var(--vp-c-bg);
  stroke: var(--vp-c-text-3);
  stroke-width: 1;
}
.memory-layout .mt-under {
  fill: var(--vp-c-bg);
}
.memory-layout .mt-cell.mt-value {
  stroke: var(--vp-c-text-1);
  stroke-width: 1.5;
}
.memory-layout .mt-cell.mt-yes {
  fill: var(--vp-c-green-soft);
  stroke: var(--vp-c-green-1);
  stroke-width: 1.5;
}
.memory-layout .mt-cell.mt-no {
  fill: var(--vp-c-red-soft);
  stroke: var(--vp-c-red-1);
}
.memory-layout .mt-cell.mt-any {
  stroke: var(--vp-c-divider);
}
.memory-layout .mt-cell.mt-dashed {
  stroke-dasharray: 5 3;
}
.memory-layout text.mt-skip,
.memory-layout text.mt-any {
  fill: var(--vp-c-text-3);
}
.memory-layout .mt-text.mt-yes,
.memory-layout .mt-result.mt-yes {
  fill: var(--vp-c-green-1);
  font-weight: 700;
}
.memory-layout .mt-text.mt-no,
.memory-layout .mt-result.mt-no {
  fill: var(--vp-c-red-1);
}
.memory-layout .mt-result,
.memory-layout .mt-note {
  font-family: var(--vp-font-family-base);
  font-size: 12px;
}
.memory-layout .mt-note {
  fill: var(--vp-c-text-2);
}
.memory-layout .mt-guide {
  stroke: var(--vp-c-text-3);
  stroke-width: 1;
  stroke-dasharray: 1 4;
}
/* Between the parts of a match or timeline diagram. */
.memory-layout .mt-split {
  fill: none;
  stroke: var(--vp-c-text-3);
  stroke-width: 1;
  stroke-dasharray: 6 4;
}
/* Only in flow diagrams. */
.memory-layout .fl-note {
  font-family: var(--vp-font-family-base);
  font-size: 12px;
  fill: var(--vp-c-text-2);
}
.memory-layout .ml-arrow.fl-yes {
  stroke: var(--vp-c-green-1);
}
.memory-layout .ml-head.fl-yes,
.memory-layout .fl-note.fl-yes {
  fill: var(--vp-c-green-1);
}
.memory-layout .ml-arrow.fl-no {
  stroke: var(--vp-c-red-1);
}
.memory-layout .ml-head.fl-no,
.memory-layout .fl-note.fl-no {
  fill: var(--vp-c-red-1);
}
.memory-layout .ml-arrow.fl-any {
  stroke: var(--vp-c-text-3);
}
.memory-layout .ml-head.fl-any {
  fill: var(--vp-c-text-3);
}
/* Only in timeline diagrams. */
.memory-layout .tl-band {
  fill: var(--vp-c-default-soft);
  opacity: 0.5;
}
.memory-layout .tl-title {
  font-family: var(--vp-font-family-base);
  font-size: 14px;
  font-weight: 600;
}
.memory-layout .tl-name {
  font-size: 13px;
}
.memory-layout .tl-ref {
  fill: none;
  stroke: var(--vp-c-text-2);
  stroke-width: 1.5;
  stroke-dasharray: 4 3;
}
.memory-layout .tl-ref.tl-gives {
  stroke-dasharray: none;
}
.memory-layout .tl-refhead {
  fill: var(--vp-c-text-2);
}
.memory-layout .tl-bar {
  fill: var(--vp-c-brand-soft);
  stroke: var(--vp-c-brand-1);
  stroke-width: 1.5;
}
.memory-layout .tl-bar.tl-soft {
  fill: var(--vp-c-default-soft);
  stroke: var(--vp-c-text-3);
}
/* Each state has a pattern as well as a colour, for colour-blind readers. */
.memory-layout .tl-bar.tl-use {
  fill: color-mix(in srgb, var(--vp-c-green-1) 35%, transparent);
  stroke: var(--vp-c-green-1);
}
.memory-layout .tl-bar.tl-off {
  fill: none;
  stroke: #ca8a04;
  stroke-dasharray: 4 3;
}
.memory-layout .tl-bar.tl-hidden {
  fill: none;
  stroke: var(--vp-c-text-3);
}
.memory-layout .tl-stripes {
  fill: none;
  stroke: var(--vp-c-text-3);
  stroke-width: 1;
}
.memory-layout .tl-bar.tl-bad {
  fill: var(--vp-c-red-soft);
  stroke: var(--vp-c-red-1);
}
/* Only in bars diagrams. */
.memory-layout .br-bar {
  fill: var(--vp-c-brand-1);
}
/* Only in rooms diagrams. */
.memory-layout .rm-room {
  fill: none;
  stroke: var(--vp-c-text-3);
  stroke-width: 1.5;
}
.memory-layout .rm-wall {
  fill: var(--vp-c-text-2);
}
.memory-layout .rm-window {
  fill: color-mix(in srgb, #38bdf8 35%, var(--vp-c-bg));
  stroke: var(--vp-c-text-2);
  stroke-width: 1.5;
}
.memory-layout .rm-tag,
.memory-layout .rm-mark {
  fill: var(--vp-c-brand-1);
}
.memory-layout .rm-alias {
  fill: var(--vp-c-default-soft);
  stroke: var(--vp-c-text-3);
  stroke-width: 1.5;
}
.memory-layout .rm-gone {
  fill: none;
  stroke: var(--vp-c-text-3);
  stroke-width: 1.5;
  stroke-dasharray: 2 4;
}
.memory-layout text.rm-name {
  fill: var(--vp-c-bg);
  font-weight: 700;
}
.memory-layout text.rm-code {
  fill: var(--vp-c-brand-1);
  font-weight: 600;
}
.memory-layout text.rm-text,
.memory-layout text.rm-note {
  font-family: var(--vp-font-family-base);
  font-size: 12.5px;
}
.memory-layout text.rm-note {
  fill: var(--vp-c-text-2);
}
.memory-layout text.rm-old {
  fill: var(--vp-c-text-2);
}
/* Only in board diagrams. Wood and stones keep their own colours, so that
   black is black in the dark theme, too. */
.memory-layout .bd-wood {
  fill: #e6c48a;
}
.dark .memory-layout .bd-wood {
  fill: #b8935a;
}
.memory-layout .bd-line {
  fill: none;
  stroke: #5d4523;
  stroke-width: 1;
}
.memory-layout .bd-black {
  fill: #1c1c1e;
  stroke: #000;
}
.memory-layout .bd-white {
  fill: #fdfdfb;
  stroke: #55504a;
}
.memory-layout .bd-mark {
  fill: #c8371b;
}
.memory-layout .bd-mark.bd-ring {
  fill: none;
  stroke: #e0502f;
  stroke-width: 2.5;
}
.memory-layout text.bd-number {
  font-size: 12px;
  font-weight: 700;
}
.memory-layout text.bd-on-black {
  fill: #fff;
}
.memory-layout text.bd-on-white,
.memory-layout text.bd-on-wood {
  fill: #1c1c1e;
}
</style>
