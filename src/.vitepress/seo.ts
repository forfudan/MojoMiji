// What search engines and link previews read: the title, the description, the
// canonical address, the preview image, and the structured data of each page.
//
// Everything is worked out from the chapter itself, so a new chapter needs no
// extra work. If the result reads badly, write `title:` or `description:` in
// the front matter of the chapter: it is then used as it stands.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import type { HeadConfig, PageData, TransformContext } from 'vitepress'

export const SITE = 'https://mojo-lang.com'
const NAME = 'Mojo Miji'
const IMAGE = `${SITE}/og.png`
const IMAGE_ALT = 'Mojo Miji: a free book that teaches Mojo to Python users'
const AUTHOR = { '@type': 'Person', name: 'Yuhao Zhu', url: 'https://zhuyuhao.com' }

// Cloudflare Pages names the branch it builds. The preview of the next version
// (branch `dev`) must not appear in search results next to the real book.
const isPreview = process.env.CF_PAGES_BRANCH === 'dev'

// Pages that only say that the text is yet to come, or only introduce a part.
// They stay reachable, but they are left out of the sitemap.
const SHORT = 100 // words

/** "basic/copy.md" -> "https://mojo-lang.com/basic/copy" */
const urlOf = (relativePath: string): string =>
  `${SITE}/${relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '')}`

/** The Markdown of a page, without front matter, code, and boxes. */
const proseOf = (file: string): string =>
  fs
    .readFileSync(file, 'utf8')
    .replace(/^---\n[\s\S]*?\n---\n/, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/^(`{3,})[\s\S]*?^\1\s*$/gm, '')
    .replace(/^(:{3,})[^\n]*\n[\s\S]*?^\1\s*$/gm, '')

/** Markdown of one paragraph -> plain text. */
const plain = (text: string): string =>
  text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[\^[^\]]*\]/g, '')
    .replace(/\[\[toc\]\]/gi, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[a-z/][^>]*>/gi, '')
    .replace(/(\*\*\*|\*\*|\*|`)/g, '')
    .replace(/\s+/g, ' ')
    .trim()

/** VitePress does not escape a straight quote in `description`. */
const curly = (text: string): string =>
  text.replace(/(^|[\s(])"/g, '$1“').replace(/"/g, '”')

/** The first sentences of a chapter, before its first section. */
function opening(markdown: string): string {
  const sentences = markdown
    .split(/^## /m)[0]
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    // No headings, quotes, lists, tables, images, or the line with the author.
    .filter((p) => p && !/^(#|>|[-*+] |\d+\. |\||!\[|<|\[\^|by \[|\$\$)/.test(p))
    .map(plain)
    // "This chapter covers the following topics:" leads to a list.
    .filter((p) => p && !p.endsWith(':'))
    .join(' ')
    .split(/(?<=[.!?]["”)]?)(?<!\b(?:e\.g|i\.e|etc|vs)\.)\s+(?=["“(]?[A-Z])/)

  let out = ''
  for (const sentence of sentences) {
    const next = out ? `${out} ${sentence}` : sentence
    if (next.length > 170) break
    out = next
  }
  // One long sentence: cut it between two words.
  return out || (sentences[0] && `${sentences[0].slice(0, 160).replace(/[\s,;:(]+\S*$/, '')}…`) || ''
}

/** The sections of a chapter, in one sentence. */
function topics(title: string, markdown: string): string {
  const names = [...markdown.matchAll(/^## (.+)$/gm)]
    .map((match) => plain(match[1].replace(/\s*\{#.*\}\s*$/, '')))
    .filter((name) => !/^(next step|exercises|summary|further reading|older spellings)/i.test(name))
  if (names.length < 2) return ''
  let out = /python/i.test(title) ? `${title}:` : `${title}, for Python users:`
  names.forEach((name, i) => {
    if (i > 0 && out.length + name.length > 165) return
    out += `${i ? ' ·' : ''} ${name}`
  })
  return out
}

/**
 * An opening that makes sense on its own in a list of search results is used
 * as it is. Many chapters begin by looking back ("In the last chapter, ...")
 * or are about programming in general. Those are described by their sections.
 */
export function describe(title: string, markdown: string): string {
  const first = opening(markdown)
  const alone =
    first.length >= 70 &&
    /Mojo/.test(first) &&
    !/^(now|in (the )?(last|previous|chapter)|the last|we have|as |although|though )/i.test(first)
  return curly(alone ? first : topics(title, markdown) || first)
}

/** "Functions" -> "Functions in Mojo". The name of the site is added later. */
const titleOf = (page: PageData): string =>
  /mojo/i.test(page.title) || !/^(basic|advanced)\//.test(page.relativePath)
    ? page.title
    : `${page.title} in Mojo`

export function transformPageData(page: PageData, ctx: TransformContext | any) {
  if (page.isNotFound || page.relativePath === '404.md') return
  const source = proseOf(path.join(ctx.siteConfig.srcDir, page.filePath))
  const title = page.frontmatter.title ? page.title : titleOf(page)
  const description = curly(
    page.frontmatter.description || describe(title, source) || ctx.siteConfig.site.description,
  )
  const url = urlOf(page.relativePath)
  const home = page.relativePath === 'index.md'

  // These tags go through the front matter, because VitePress then also
  // updates them when the reader moves to another chapter.
  const head: HeadConfig[] = [
    isPreview
      ? ['meta', { name: 'robots', content: 'noindex' }]
      : ['link', { rel: 'canonical', href: url }],
    ['meta', { property: 'og:type', content: home ? 'website' : 'article' }],
    ['meta', { property: 'og:site_name', content: NAME }],
    ['meta', { property: 'og:title', content: title }],
    ['meta', { property: 'og:description', content: description }],
    ['meta', { property: 'og:url', content: url }],
    ['meta', { property: 'og:image', content: IMAGE }],
    ['meta', { property: 'og:image:width', content: '1200' }],
    ['meta', { property: 'og:image:height', content: '630' }],
    ['meta', { property: 'og:image:alt', content: IMAGE_ALT }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
  ]

  page.frontmatter.head = [...(page.frontmatter.head ?? []), ...head]
  return { title, description }
}

// --- structured data ---------------------------------------------------------

const book = {
  '@type': 'Book',
  '@id': `${SITE}/#book`,
  name: NAME,
  alternateName: "A Guide to Mojo Programming Language from A Pythonista's Perspective",
  url: `${SITE}/`,
  author: AUTHOR,
  inLanguage: 'en',
  bookFormat: 'https://schema.org/EBook',
  isAccessibleForFree: true,
  license: 'https://creativecommons.org/licenses/by-nc-nd/4.0/',
}

/** The part of the book that lists this page in the sidebar. */
function partOf(sidebar: any, link: string): { text: string; link?: string } | undefined {
  for (const part of sidebar?.['/'] ?? []) {
    if (part.items?.some((item: any) => item.link === link)) return part
  }
}

export function transformHead(ctx: TransformContext): HeadConfig[] {
  const { pageData: page, siteConfig } = ctx
  if (page.isNotFound || page.relativePath === '404.md') return []
  const url = urlOf(page.relativePath)
  const graph: object[] = []

  if (page.relativePath === 'index.md') {
    graph.push({ '@type': 'WebSite', '@id': `${SITE}/#website`, name: NAME, url: `${SITE}/` }, {
      ...book,
      description: page.description,
      image: IMAGE,
    })
  } else {
    graph.push({
      // Google documents `Article`; `TechArticle` is the closer schema.org type.
      '@type': ['Article', 'TechArticle'],
      headline: page.title,
      description: page.description,
      url,
      image: IMAGE,
      author: AUTHOR,
      inLanguage: 'en',
      ...(page.lastUpdated && { dateModified: new Date(page.lastUpdated).toISOString() }),
      isPartOf: { '@type': 'Book', '@id': book['@id'], name: NAME, url: book.url },
    })
    const link = `/${page.relativePath.replace(/\.md$/, '')}`
    const part = partOf(siteConfig.site.themeConfig.sidebar, link)
    const trail = [{ name: NAME, item: `${SITE}/` }]
    if (part?.link) trail.push({ name: part.text, item: `${SITE}${part.link}` })
    trail.push({ name: page.title, item: url })
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: trail.map((step, i) => ({ '@type': 'ListItem', position: i + 1, ...step })),
    })
  }

  // `<` is escaped so that no text can close the script element.
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })
  return [['script', { type: 'application/ld+json' }, json.replace(/</g, '\\u003c')]]
}

// --- dates and sitemap -------------------------------------------------------

/**
 * Cloudflare clones only the last commit, and every page would then seem to
 * have changed today. So the rest of the history is fetched first. If that
 * fails, no dates are given at all, which is better than false ones.
 */
export const hasHistory = ((): boolean => {
  const git = (...args: string[]): string =>
    execFileSync('git', args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 60_000,
    }).trim()
  const isShallow = () => git('rev-parse', '--is-shallow-repository') !== 'false'
  try {
    if (process.env.CF_PAGES && isShallow()) git('fetch', '--unshallow')
    return !isShallow()
  } catch {
    return false
  }
})()

export const sitemapItems = (srcDir: string) => (items: any[]) =>
  items.filter((item) => {
    // Old pages on NuMojo that the book no longer links to.
    if (/^\/?numojo\//.test(item.url)) return false
    const name = item.url.replace(/^\//, '').replace(/\.html$/, '') || 'index'
    const file = ['', 'miji/'].map((dir) => path.join(srcDir, `${dir}${name}.md`)).find(fs.existsSync)
    return !file || proseOf(file).split(/\s+/).length >= SHORT
  })
