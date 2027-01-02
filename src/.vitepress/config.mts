import { defineConfig } from 'vitepress'
import mdFootnote from "markdown-it-footnote"
import mdContainer from "markdown-it-container"
import path from "node:path"
import tailwind from "tailwindcss"
import autoprefixer from "autoprefixer"
import { groupIconMdPlugin, groupIconVitePlugin } from 'vitepress-plugin-group-icons'
import memoryPlugin from "./theme/memory/markdown-it-memory.js"
import { SITE, hasHistory, sitemapItems, transformHead, transformPageData } from "./seo"

// https://vitepress.dev/reference/site-config
export default defineConfig({
  title: "Mojo Miji",
  description: "A free online Mojo book and tutorial for Python users, with examples you can edit and run, comparisons with Python and Rust, and diagrams of the memory layout.",
  lang: "en",
  // Titles, descriptions, canonical addresses, and structured data: see seo.ts.
  transformPageData,
  transformHead,
  lastUpdated: hasHistory,
  // Links without `.html`, as Cloudflare serves them. With `.html`, every link
  // inside the book went through a redirect.
  cleanUrls: true,
  sitemap: {
    hostname: SITE,
    transformItems: sitemapItems(path.resolve(__dirname, "..")),
  },
  outDir: "../dist",
  // The book is served at the root of the site: src/miji/basic/copy.md becomes
  // /basic/copy. Old links that start with /miji/ still work, because
  // src/public/_redirects sends them to the new address.
  rewrites: { "miji/:rest*": ":rest*" },
  markdown: {
    math: true,
    theme: {
      light: "light-plus",
      dark: "material-theme-palenight",
    },
    config: (md) => {
      // Memory diagrams (```memory). It must come first: see the plugin file.
      md.use(memoryPlugin)
      md.use(mdFootnote, groupIconMdPlugin)

      // Code in tables may break after `.`, `(`, `[`, and `_`, for phones.
      md.core.ruler.push("code-in-tables", (state) => {
        let inCell = false
        for (const token of state.tokens) {
          if (/^t[hd]_(open|close)$/.test(token.type)) inCell = token.nesting === 1
          if (!inCell) continue
          for (const child of token.children ?? []) {
            if (child.type === "code_inline") child.meta = { ...child.meta, inCell }
          }
        }
      })
      const inlineCode = md.renderer.rules.code_inline!
      md.renderer.rules.code_inline = (tokens, idx, options, env, self) => {
        const html = inlineCode(tokens, idx, options, env, self)
        if (!tokens[idx].meta?.inCell) return html
        return html.replace(/(?<=>[^<]*)([.([](?=[A-Za-z_])|(?<=[A-Za-z0-9])_(?=[A-Za-z0-9]))/g, "$1<wbr>")
      }

      // --- a header line on every code block ---------------------------------
      // VitePress draws a tab bar for a `::: code-group`, and it builds that
      // bar from the fences inside the group. So a block standing on its own
      // is wrapped in a group of one here, at build time, and comes out with
      // the same header. No Markdown file has to change.
      //
      // The header names the language, which the faint label in the corner did
      // badly, and it gives the Run button a place of its own.
      //
      // Blocks that are not code in a language are left alone: `console` holds
      // what a program printed, `txt` holds diagrams and file trees. Neither
      // has a name worth putting in a header.
      const plain = new Set(["", "console", "txt", "text", "output"])

      const inGroup = (tokens: any[], i: number): boolean => {
        for (let j = i - 1; j >= 0; j--) {
          if (tokens[j].type === "container_code-group_open") return true
          if (tokens[j].type === "container_code-group_close") return false
        }
        return false
      }

      // --- output written into the page --------------------------------------
      // An `output` fence holds what the program above it printed. It is not a
      // language, so it must not become a tab of its own: VitePress builds the
      // tab bar from the fences in a group, and it switches tabs by position.
      //
      // So the fences are lifted out of the group here, before any of that
      // happens, each one remembering which fence it was sitting under. The
      // renderer turns that into `data-prefill="<n>"`, and the script fills the
      // panel of block number n. Outside a group there is nothing to lift and
      // nothing to count: an output block simply belongs to the block above it.
      //
      // Outside a group there is nothing to lift, and the output belongs to the
      // code block above it. A sentence is allowed to stand in between --
      // "Running this gives:" -- so the search walks back over paragraphs and
      // lists, and stops at anything else. The script walks the rendered page
      // by the same rule.
      //
      // The language may be named, as in ```output python. That is for whoever
      // reads the Markdown; the position is what decides. Naming the wrong one
      // stops the build, which is the point of allowing the name at all.
      const langOf = (token: any): string => token.info.trim().split(/\s+/)[0]

      // What an output block may look back over on its way to its own code
      // block. Prose, in other words, and the walls of a code group.
      const passable = new Set([
        "paragraph_open",
        "paragraph_close",
        "inline",
        "bullet_list_open",
        "bullet_list_close",
        "ordered_list_open",
        "ordered_list_close",
        "list_item_open",
        "list_item_close",
      ])

      md.core.ruler.push("miji-output", (state) => {
        const tokens = state.tokens
        const where = state.env?.relativePath ?? "a Markdown file"

        for (let i = 0; i < tokens.length; i++) {
          if (tokens[i].type !== "container_code-group_open") continue

          const lifted: any[] = []
          let blocks = 0 // code fences seen so far in this group
          let above = "" // the language of the last one
          let j = i + 1

          for (; j < tokens.length; j++) {
            const token = tokens[j]
            if (token.type === "container_code-group_close") break
            if (token.type !== "fence" || token.tag !== "code") continue

            if (langOf(token) !== "output") {
              blocks++
              above = langOf(token)
              continue
            }

            if (blocks === 0) {
              throw new Error(
                `In ${where}: an \`output\` block opens a code group. ` +
                `It has to follow the block whose output it is.`,
              )
            }
            const named = token.info.trim().split(/\s+/)[1]
            if (named && named !== above) {
              throw new Error(
                `In ${where}: \`output ${named}\` follows a ${above} block. ` +
                `An output block belongs to the block right above it.`,
              )
            }

            token.meta = { ...(token.meta ?? {}), prefill: blocks - 1 }
            lifted.push(token)
            tokens.splice(j, 1)
            j-- // the next token has slid into this place
          }

          // Back into the page, in order, just after the group.
          tokens.splice(j + 1, 0, ...lifted)
          i = j + lifted.length
        }

        // The blocks that were never in a group. Each one has to find the code
        // block it belongs to, and the build stops if it cannot: an output
        // block with nothing to fill would quietly turn back into an ordinary
        // code block, which is the kind of failure you only notice much later.
        for (let i = 0; i < tokens.length; i++) {
          const token = tokens[i]
          if (token.type !== "fence" || token.tag !== "code") continue
          if (langOf(token) !== "output") continue
          if (token.meta?.prefill !== undefined) continue // came out of a group

          let j = i - 1
          while (j >= 0 && passable.has(tokens[j].type)) j--

          // A group ends here, so the output belongs to the tab that is open,
          // which is the first one. Two tabs with one output between them is
          // what the numbered form above is for.
          let owner = tokens[j]
          if (owner?.type === "container_code-group_close") {
            for (let k = j - 1; k >= 0; k--) {
              if (tokens[k].type === "container_code-group_open") break
              if (tokens[k].type === "fence" && tokens[k].tag === "code") {
                owner = tokens[k]
              }
            }
          }

          if (owner?.type !== "fence" || owner.tag !== "code") {
            throw new Error(
              `In ${where}: an \`output\` block on line ${(token.map?.[0] ?? -1) + 1} ` +
              `has no code block above it. An output block belongs to the ` +
              `block it came from, with nothing but prose in between.`,
            )
          }
          const named = token.info.trim().split(/\s+/)[1]
          if (named && named !== langOf(owner)) {
            throw new Error(
              `In ${where}: \`output ${named}\` on line ${(token.map?.[0] ?? -1) + 1} ` +
              `follows a ${langOf(owner)} block. An output block belongs to ` +
              `the block above it.`,
            )
          }
        }
      })

      md.core.ruler.push("miji-code-group", (state) => {
        const tokens = state.tokens
        for (let i = 0; i < tokens.length; i++) {
          const token = tokens[i]
          if (token.type !== "fence" || token.tag !== "code") continue
          if (plain.has(token.info.trim().split(/\s+/)[0])) continue
          if (inGroup(tokens, i)) continue

          const open = new state.Token("container_code-group_open", "div", 1)
          const close = new state.Token("container_code-group_close", "div", -1)
          open.block = true
          close.block = true
          tokens.splice(i, 0, open)
          tokens.splice(i + 2, 0, close)
          i += 2 // past the fence and the token now closing it
        }
      })

      // --- Run buttons on code blocks ----------------------------------------
      // A block gets a Run button only if it is a complete program. What that
      // means depends on the language, but in every one of these it comes down
      // to the same thing: does the block have a `main`?
      //
      // Mojo and Python are the two the Miji is about. The other five are here
      // because the Miji compares Mojo to them, and because Compiler Explorer
      // runs them all through the very same request. Adding one costs a line.
      const RUNNABLE: Record<string, RegExp> = {
        mojo: /^\s*(def|fn)\s+main\s*\(/m,
        python: /^\s*def\s+main\s*\(/m,
        c: /^\s*(int|void)\s+main\s*\(/m,
        rust: /^\s*fn\s+main\s*\(/m,
        go: /^\s*func\s+main\s*\(/m,
        swift: /^\s*func\s+main\s*\(/m,
        zig: /^\s*pub\s+fn\s+main\s*\(/m,
      }

      // Two markers in the fence line override the guess:
      //   ```mojo run     -- always give this block a Run button
      //   ```mojo norun   -- never give this block a Run button
      // `norun` earns its keep more often than you would think. Godbolt has a
      // bare compiler and no package manager, so a block that imports a library
      // cannot run there (except `BigInt` of decimo, see mojoRunner.ts); and it stops a program after about twenty seconds,
      // so a deliberately slow one cannot either.
      //
      // Two more markers are only for tools/check_code.py, see there:
      //   ```mojo fails   -- the code must not run
      //   ```mojo nocheck -- the script does not run the code
      const MARKS = ["run", "norun", "fails", "nocheck"]
      const isRunnable = (token: any): boolean => {
        const words = token.info.trim().split(/\s+/)
        const rule = RUNNABLE[words[0]]
        if (!rule) return false
        const marked = words.slice(1)
        if (marked.includes("norun")) return false
        return marked.includes("run") || rule.test(token.content)
      }

      // The block itself only gets a mark, naming its language, so that the
      // script knows which compiler to ask, and so that the reader can click
      // the code to edit it.
      const fence = md.renderer.rules.fence!
      md.renderer.rules.fence = (tokens, idx, opts, env, self) => {
        const token = tokens[idx]
        const words = token.info.trim().split(/\s+/)

        // --- output written into the page -----------------------------------
        // A `console` block shows what a program printed, as a second code
        // block under the first. Write `output` instead and the script lifts
        // it into the output panel of the block above, so that the page looks
        // the way it does once you have pressed Run. Pressing Run really does
        // then replace it.
        //
        // It stays an ordinary code block in the HTML, so it is still there
        // if the script never runs, and still there for a search engine.
        if (words[0] === "output") {
          token.info = "text"
          // The number is the block of the group above that this output came
          // from. Without one, the output belongs to the block above it.
          const owner = token.meta?.prefill
          const mark =
            owner === undefined ? "data-prefill" : `data-prefill="${owner}"`
          return fence(tokens, idx, opts, env, self).replace(
            /^<div class="language-/,
            `<div ${mark} class="language-`,
          )
        }

        if (!(words[0] in RUNNABLE)) return fence(tokens, idx, opts, env, self)

        const runnable = isRunnable(token)
        // Keep the markers out of the fence line, so that the highlighter
        // never sees them.
        token.info = words.filter((w) => !MARKS.includes(w)).join(" ")

        const html = fence(tokens, idx, opts, env, self)
        if (!runnable) return html
        return html.replace(
          /^<div class="language-/,
          `<div data-run="${words[0]}" class="language-`,
        )
      }

      // The button goes at the right end of the header line, and it belongs to
      // whichever tab is open. In a group whose Mojo tab can run and whose
      // Rust tab cannot, it is there on the one and gone on the other; the CSS
      // does that, by looking at which block is showing.
      const button =
        '<button class="mojo-run" type="button" ' +
        'title="Run this program">' +
        '<span class="mojo-run-icon"></span>' +
        '<span class="mojo-btn-text">Run</span></button>'

      const groupOpen = md.renderer.rules["container_code-group_open"]!
      md.renderer.rules["container_code-group_open"] = (
        tokens, idx, opts, env, self,
      ) => {
        const html = groupOpen(tokens, idx, opts, env, self)
        let runnable = false
        for (let i = idx + 1; i < tokens.length; i++) {
          const token = tokens[i]
          if (token.type === "container_code-group_close") break
          if (token.type === "fence" && isRunnable(token)) {
            runnable = true
            break
          }
        }
        if (!runnable) return html
        return html.replace(
          '</div><div class="blocks">',
          `${button}</div><div class="blocks">`,
        )
      }

      // Two containers of our own, on top of VitePress's
      // info / tip / warning / danger / details.
      //   ::: python                -- how the same thing is done in Python
      //   ::: background Some title -- optional history: why Mojo is the way
      //                                it is, with links to the discussions
      for (const [name, fallback] of [["python", "COMING FROM PYTHON"]]) {
        md.use(mdContainer, name, {
          render(tokens, idx) {
            const token = tokens[idx]
            if (token.nesting !== 1) return "</div>\n"
            const title = token.info.trim().slice(name.length).trim()
            return `<div class="${name} custom-block"><p class="custom-block-title">${
              md.renderInline(title || fallback)
            }</p>\n`
          },
        })
      }

      // A background box is closed until the reader opens it, like details,
      // because it is never needed to follow the chapter. Its summary line
      // reads "BACKGROUND · <its own title>".
      md.use(mdContainer, "background", {
        render(tokens, idx) {
          const token = tokens[idx]
          if (token.nesting !== 1) return "</details>\n"
          const title = token.info.trim().slice("background".length).trim()
          const label = '<span class="background-label">BACKGROUND</span>'
          return `<details class="background custom-block"><summary>${label}${
            title ? ` · ${md.renderInline(title)}` : ""
          }</summary>\n`
        },
      })
    }
  },
  head: [
    ['link', { rel: 'icon', href: '/icon.png', type: 'image/png' }],
    // Proves to Bing Webmaster Tools who owns the site. Keep it.
    ['meta', { name: 'msvalidate.01', content: 'E5E12256443FEFD4838B93E4F3D896A5' }],
  ],
  vite: {
    build: {
      chunkSizeWarningLimit: 1000, // Increase limit to 1000KB to suppress warning
    },
    css: {
      postcss: {
        // plugins: [tailwind(), autoprefixer()],
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '../../components'),
      }
    },
    plugins: [
      groupIconVitePlugin({
        customIcon: {
          'mojo': 'vscode-icons:file-type-mojo',
          'python': 'vscode-icons:file-type-python',
          'py': 'vscode-icons:file-type-python',
          'bash': 'vscode-icons:file-type-shell',
          'sh': 'vscode-icons:file-type-shell',
          'zsh': 'vscode-icons:file-type-shell',
          'ruby': 'vscode-icons:file-type-ruby',
          'rust': 'vscode-icons:file-type-rust',
          'perl': 'vscode-icons:file-type-perl',
          'c': 'vscode-icons:file-type-c',
          'zig': 'vscode-icons:file-type-zig',
          'go': 'vscode-icons:file-type-go',
          'swift': 'vscode-icons:file-type-swift',
          'toml': 'vscode-icons:file-type-toml',
          'yaml': 'vscode-icons:file-type-yaml',
          'json': 'vscode-icons:file-type-json',
          'md': 'vscode-icons:file-type-markdown',
        }
      })
    ]
  },
  themeConfig: {
    logo: '/icon.png',
    nav: [
      { text: 'decimo', link: 'https://decimo.mojo-lang.com' },
      { text: 'argmojo', link: 'https://argmojo.mojo-lang.com' },
      { text: 'Repo of the code', link: 'https://github.com/forfudan/my-first-mojo-project' },
      { text: 'Repo of the book ★', link: 'https://github.com/forfudan/MojoMiji' },
    ],
    logoLink: {
      link: '/',
      target: '_self',
    },
    sidebar: {
      '/': [
        {
          text: 'Table of Contents',
          link: '/'
        },
        {
          text: 'Introduction',
          link: '/intro'
        },
        {
          text: 'How to read this Miji',
          link: '/guide'
        },
        {
          text: 'PART I: START WITH MOJO',
          link: '/start/start',
          collapsed: false,
          items: [
            // {
            //   text: 'Install magic (being deprecated)', link: '/start/magic'
            // },
            {
              text: '1 Install pixi and extension', link: '/start/pixi'
            },
            {
              text: '2 Initiate Mojo project', link: '/start/project'
            },
            {
              text: '3 My first Mojo program', link: '/start/hello'
            }
          ],
        },
        {
          text: 'PART II: MOVE INTO MOJO',
          link: '/move/move',
          collapsed: false,
          items: [
            {
              text: '4 Convert Python code into Mojo', link: '/move/examples'
            },
            {
              text: '5 Things that are in common', link: '/move/common'
            },
            {
              text: '6 Things that are different', link: '/move/different'
            },
          ],
        },
        {
          text: 'PART III: BASIC MOJO',
          link: '/basic/basic',
          collapsed: false,
          items: [
            {
              text: '7 Variables', link: '/basic/variables',
            },
            {
              text: '8 Data types - basic', link: '/basic/types',
            },
            {
              text: '9 Copy and move', link: '/basic/copy',
            },
            {
              text: '10 Data types - composite', link: '/basic/composite',
            },
            {
              text: '11 Data types - dict, set, tuple', link: '/basic/collections',
            },
            {
              text: '12 Data type - string', link: '/basic/string',
            },
            {
              text: '13 Literals and type inference', link: '/basic/literal',
            },
            {
              text: '14 Functions', link: '/basic/functions',
            },
            {
              text: '15 Functions - imm, mut, and var', link: '/basic/modifiers',
            },
            {
              text: '16 Operators and assignment', link: '/basic/operators',
            },
            {
              text: '17 Control flows', link: '/basic/control',
            },
            {
              text: "18 Error handling and raises", link: '/basic/errors',
            },
            {
              text: '19 Structs', link: '/basic/structs',
            },
            {
              text: '20 Pattern matching', link: '/basic/matching',
            },
            {
              text: '21 Enums and unions', link: '/basic/enums',
            },
            {
              text: "22 Modules and packages", link: '/basic/packages',
            },
            {
              text: '23 Read and write files', link: '/basic/files',
            },
            {
              text: '24 Use Python in Mojo', link: '/basic/py4mojo',
            }
          ],
        },
        {
          text: 'PART IV: APPLY MOJO', link: '/apply/apply',
          collapsed: false,
          items: [
            {
              text: '25 Weiqi in Mojo', link: '/apply/weiqi',
            },
            {
              text: '26 Calendar app in Mojo', link: '/apply/calendar',
            },
            {
              text: '27 Use Mojo in Python', link: '/advanced/mojo4py',
            },
          ]
        },
        {
          text: 'PART V: ADVANCED MOJO', link: '/advanced/advanced',
          collapsed: false,
          items: [
            {
              text: '28 Structs - special methods', link: '/basic/iteration',
            },
            {
              text: '29 Parameterization', link: '/advanced/parameterization',
            },
            {
              text: '30 Data type - SIMD', link: '/advanced/simd',
            },
            {
              text: '31 Compile-time programming', link: '/advanced/comptime',
            },
            {
              text: '32 Generic and traits', link: '/advanced/generic',
            },
            {
              text: '33 Functions as arguments', link: '/advanced/function-arguments',
            },
            {
              text: '34 Ownership', link: '/advanced/ownership',
            },
            {
              text: '35 References and pointers', link: '/advanced/references',
            },
            {
              text: '36 Lifetimes and origins', link: '/advanced/lifetimes',
            },
            {
              text: '37 Unsafe Mojo', link: '/advanced/unsafe',
            },
          ]
        },
        {
          text: 'PART VI: EXTEND MOJO', link: '/extend/extend',
          collapsed: false,
          items: [
            {
              text: '38 Matrix library in Mojo', link: '/apply/matrix',
            },
            {
              text: '39 Arbitrary-precision numbers', link: '/extend/decimo',
            },
            {
              text: '40 Linear algebra', link: '/extend/linamo',
            },
            {
              text: '41 Chinese calendar in Mojo', link: '/extend/chinese-calendar',
            },
            {
              text: 'Afterword', link: '/extend/afterword',
            },
          ]
        },
        {
          text: 'PART VII: MISCELLANEOUS',
          link: '/misc/misc',
          collapsed: false,
          items: [
            {
              text: 'Glossary of Mojo terms',
              link: '/misc/glossary'
            },
            {
              text: 'From Python to Mojo',
              link: '/misc/from-python'
            },
            {
              text: 'Tips and warnings',
              link: '/misc/tips'
            },
            {
              text: 'Useful resources and links',
              link: '/misc/resources'
            },
            {
              text: 'About the author',
              link: '/misc/author'
            }
          ]
        },
      ],
      '/numojo': [
        { items: [{ text: 'Introduction', link: '/numojo/intro' }] },
        {
          text: 'TYPES',
          items: [
            {
              text: 'NDArray',
              link: '/numojo/ndarray'
            },
            {
              text: 'View of array',
              link: '/numojo/view'
            },
          ]
        },
      ]
    },
    footer: {
      message: "Mojo Miji - A Guide to Mojo Programming Language from A Pythonista's Perspective · 魔咒秘籍 - Pythonista 視角下的 Mojo 編程語言指南",
      copyright: "Yuhao Zhu 朱宇浩 © 2024 Under CC BY-NC-ND 4.0 license",
    },
    darkModeSwitchLabel: "Dark mode",
    langMenuLabel: "Select Language",
    returnToTopLabel: "Back to top",
    sidebarMenuLabel: "Table of Contents",
    outline: {
      level: "deep",
      label: "Sections of this chapter"
    },
    search: {
      provider: "local",
      options: {
        // Leave out the old NuMojo pages.
        _render(src, env, md) {
          const html = md.render(src, env)
          return env.relativePath.startsWith("numojo/") ? "" : html
        },
        // These functions are also sent to the browser, so they cannot use
        // anything from outside.
        miniSearch: {
          options: {
            // Names like `__init__` and `origin_of` are also kept as a whole.
            tokenize: (text) => [
              ...text.split(/[\n\r\p{Z}\p{P}]+/u),
              ...(text.match(/\w*_\w*/g) ?? []),
            ],
          },
          searchOptions: {
            boostTerm: (term) => (term.includes("_") ? 20 : 1),
            // Leave out the small words of a question, but no keywords.
            processTerm: (term) =>
              /^(a|an|the|how|what|why|does|do|can|i|of|to)$/i.test(term)
                ? null
                : term.toLowerCase(),
            // No typos in short words. Otherwise, `None` finds "one".
            fuzzy: (term) => (term.length > 4 ? 0.2 : false),
          },
        },
      },
    },
  },

  // locales: {
  //   root: {
  //     label: 'English',
  //     lang: 'en'
  //   },
  //   zht: {
  //     label: "傳統漢字",
  //     lang: "zh-Hans-CN",
  //     title: "Mojo入門指南",
  //     description: "從Python出發",
  //     themeConfig: {
  //       logo: '/icon.png',
  //       nav: [
  //         { text: '開啓攻略', link: '/zht/miji/intro' },
  //         { text: 'Mojo官網', link: 'https://www.modular.com/max/mojo/' }
  //       ],
  //       sidebar: {
  //         '/zht/miji': [
  //           {
  //             items: [{ text: '簡介', link: '/zht/miji/intro' },]
  //           },
  //           {
  //             items: [{ text: '變量', link: '/zht/miji/variables' },]
  //           },
  //           {
  //             items: [{ text: '類型', link: '/zht/miji/types' },]
  //           },
  //         ],
  //       },
  //     }
  //   },
  // },
})
