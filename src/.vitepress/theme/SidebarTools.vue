<script setup lang="ts">
// A button above the sidebar that closes or opens all parts of the book. The
// choice is remembered. The sidebar also scrolls to the current chapter when a
// page is opened.
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vitepress'

const route = useRoute()
const button = ref<HTMLElement>()
const hasParts = ref(false)
const allOpen = ref(false)
let observer: MutationObserver | undefined

const sidebar = () => button.value?.closest<HTMLElement>('.VPSidebar')
const parts = () => [...(sidebar()?.querySelectorAll<HTMLElement>('.VPSidebarItem.collapsible') ?? [])]
const isClosed = (part: HTMLElement) => part.classList.contains('collapsed')

function update() {
  hasParts.value = parts().length > 0
  allOpen.value = !parts().some(isClosed)
}

// VitePress keeps the state of each part to itself, so click on the arrows. The
// part with the current chapter stays open.
function setAll(open: boolean) {
  for (const part of parts()) {
    if (isClosed(part) === open && (open || !part.classList.contains('has-active'))) {
      part.querySelector<HTMLElement>('.caret')?.click()
    }
  }
  showCurrent()
}

// The storage can be blocked. The button then works without a memory.
const KEY = 'miji-sidebar'
function toggleAll() {
  const open = !allOpen.value
  setAll(open)
  try {
    localStorage.setItem(KEY, open ? 'open' : 'closed')
  } catch {}
}

function wantsClosed(): boolean {
  try {
    return localStorage.getItem(KEY) === 'closed'
  } catch {
    return false
  }
}

async function showCurrent() {
  await nextTick()
  requestAnimationFrame(() => {
    const bar = sidebar()
    const item = [...(bar?.querySelectorAll('.VPSidebarItem.is-active > .item') ?? [])].pop()
    if (!bar || !item?.getClientRects().length) return // the part may be closed
    const top = item.getBoundingClientRect().top - bar.getBoundingClientRect().top
    if (top < 100 || top > bar.clientHeight - 60) bar.scrollTop += top - bar.clientHeight / 2
  })
}

onMounted(() => {
  observer = new MutationObserver(update)
  observer.observe(sidebar()!, { subtree: true, childList: true, attributeFilter: ['class'] })
  update()
  if (wantsClosed()) setAll(false)
  else showCurrent()
})
onBeforeUnmount(() => observer?.disconnect())
watch(() => route.path, showCurrent)
</script>

<template>
  <div ref="button" class="sidebar-tools">
    <button v-show="hasParts" type="button" @click="toggleAll">
      {{ allOpen ? 'Collapse all' : 'Expand all' }}
    </button>
  </div>
</template>

<style>
/* Keep a link that gets the keyboard focus out from under the button. */
.VPSidebar {
  scroll-padding-top: 100px;
}
</style>

<style scoped>
.sidebar-tools {
  display: flex;
  justify-content: flex-end;
  position: sticky;
  top: -32px; /* the padding of the sidebar on phones */
  z-index: 1;
  min-height: 32px;
  padding: 4px 0;
  background-color: var(--vp-sidebar-bg-color);
}

@media (min-width: 960px) {
  .sidebar-tools {
    top: 0;
  }
}

button {
  font-size: 12px;
  line-height: 24px;
  color: var(--vp-c-text-2);
}

button:hover {
  color: var(--vp-c-brand-1);
}
</style>
