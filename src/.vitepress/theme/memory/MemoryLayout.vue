<script setup>
// Draws a memory diagram: rows of boxes in stack and heap blocks, and arrows
// from a pointer's box to the box it points at. The Markdown plugin hands it
// the parsed ```memory block as JSON; it can also be given an object directly:
//   <MemoryLayout :spec="{ blocks: [...], arrows: [...] }" />
// With kind="values" it draws a parsed ```values block instead: values as
// boxes of fields, placed by values-layout.js, and the pointers between them.
// The layout is worked out here, during server rendering, so the SVG is in the
// HTML and the page does not move when the script loads.
import { computed } from "vue"
import { layout } from "./layout.js"
import { layoutValues } from "./values-layout.js"

const props = defineProps({
  spec: { type: [Object, String], required: true },
  kind: { type: String, default: "memory", validator: (k) => k === "memory" || k === "values" },
})

const scene = computed(() => {
  const spec = typeof props.spec === "string" ? JSON.parse(props.spec) : props.spec
  return props.kind === "values" ? layoutValues(spec) : layout(spec)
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
</style>
