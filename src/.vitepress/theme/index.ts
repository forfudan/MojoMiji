// https://vitepress.dev/guide/custom-theme
import { h } from 'vue'
import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme-without-fonts'
import { useMediumZoomProvider } from '../hooks'
import './style.css'
import './fonts.css'
import './custom.css'
import './mojoRunner.css'
import { useMojoRunner } from './mojoRunner'
import MemoryLayout from './memory/MemoryLayout.vue'
import SidebarTools from './SidebarTools.vue'
// Group icons plugin
import 'virtual:group-icons.css'

export default {
  extends: DefaultTheme,

  Layout: () => h(DefaultTheme.Layout, null, { 'sidebar-nav-before': () => h(SidebarTools) }),

  enhanceApp({ app, router, siteData }) {
    // Memory diagrams, from ```memory blocks
    app.component('MemoryLayout', MemoryLayout)
    // 图片放大
    useMediumZoomProvider(app, router)
  },

  // Run buttons on Mojo code blocks. This one goes in `setup()` rather than
  // `enhanceApp()`, because it needs to wait for the page to be mounted.
  setup() {
    useMojoRunner()
  }
} satisfies Theme