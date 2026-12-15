import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import MarkdownIt from 'markdown-it'
import hljs from 'highlight.js/lib/common'
import http from 'highlight.js/lib/languages/http'
import * as katexModule from '@vscode/markdown-it-katex'
const katexPlugin = katexModule.default?.default || katexModule.default

const here = path.dirname(fileURLToPath(import.meta.url))
const siteDir = path.resolve(here, '..')
const repoRoot = path.resolve(siteDir, '..')
const outJson = path.join(siteDir, 'src', 'content.json')
const publicContent = path.join(siteDir, 'public', 'content')

const warnings = []
const warn = (msg) => warnings.push(msg)

hljs.registerLanguage('http', http)

const md = new MarkdownIt({
  html: false,
  linkify: false,
  highlight(str, lang) {
    if (lang && hljs.getLanguage(lang)) {
      try {
        return `<pre><code class="hljs language-${md.utils.escapeHtml(lang)}">${hljs.highlight(str, { language: lang, ignoreIllegals: true }).value}</code></pre>`
      } catch {}
    }
    return `<pre><code class="hljs">${md.utils.escapeHtml(str)}</code></pre>`
  }
}).use(katexPlugin, { throwOnError: false })

const defaultLinkOpen =
  md.renderer.rules.link_open || ((tokens, idx, options, env, self) => self.renderToken(tokens, idx, options))
md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
  const href = tokens[idx].attrGet('href') || ''
  if (/^https?:\/\//.test(href)) {
    tokens[idx].attrSet('target', '_blank')
    tokens[idx].attrSet('rel', 'noopener noreferrer')
  }
  return defaultLinkOpen(tokens, idx, options, env, self)
}

// Terminal-style code blocks: the first info-string word stays the language
// (highlighting behavior is unchanged), any remainder becomes a custom title
// rendered in a window header above the code.
const defaultFence = md.renderer.rules.fence
md.renderer.rules.fence = (tokens, idx, options, env, self) => {
  const token = tokens[idx]
  const rawInfo = (token.info || '').trim()
  const langWord = rawInfo ? rawInfo.split(/\s+/)[0] : ''
  const customTitle = rawInfo.length > langWord.length ? rawInfo.slice(langWord.length).trim() : ''
  // keep only the language word so the stock rule and highlighter see the same input as before
  const prevInfo = token.info
  token.info = langWord
  const body = defaultFence(tokens, idx, options, env, self)
  token.info = prevInfo
  // non-standard fence outputs (e.g. math) stay untouched
  if (!body.startsWith('<pre')) return body
  const label = md.utils.escapeHtml(customTitle || langWord.toLowerCase() || 'text')
  return (
    '<div class="code-term"><div class="code-term-head">' +
    '<span class="tl" aria-hidden="true"><span></span><span></span><span></span></span>' +
    `<span class="code-term-title">${label}</span>` +
    '</div>' +
    body +
    '</div>'
  )
}

const categories = fs
  .readdirSync(repoRoot, { withFileTypes: true })
  .filter(
    (e) =>
      e.isDirectory() &&
      !e.name.startsWith('.') &&
      !['drafts', 'website', 'node_modules'].includes(e.name)
  )
  .map((e) => e.name)
  .sort()
const catSet = new Set(categories)

let summaries = {}
let names = {}
let titles = {}
let categoryNames = {}
let contact = {}
let metaCfg = { siteName: "Vz0n's Discord Bug Hunting", description: 'Security writeups: bugs found across the Discord ecosystem — bots, dashboards and apps.' }
try {
  const cfg = JSON.parse(fs.readFileSync(path.join(siteDir, 'config.json'), 'utf8'))
  summaries = cfg.summaries || {}
  names = cfg.names || {}
  titles = cfg.titles || {}
  categoryNames = cfg.categoryNames || {}
  contact = cfg.contact || {}
  if (cfg.meta) metaCfg = cfg.meta
} catch (e) {
  warn(`could not load config.json: ${String(e).slice(0, 100)}`)
}

const copied = new Set()
function copyAsset(cat, rel) {
  const src = path.join(repoRoot, cat, rel)
  if (!fs.existsSync(src)) {
    warn(`[${cat}] missing asset: ${rel}`)
    return null
  }
  const destDir = path.join(publicContent, cat)
  fs.mkdirSync(destDir, { recursive: true })
  const name = path.basename(rel)
  if (!copied.has(`${cat}/${name}`)) {
    fs.copyFileSync(src, path.join(destDir, name))
    copied.add(`${cat}/${name}`)
  }
  return name
}

function preprocess(cat, text) {
  // protect fenced code blocks from rewrites
  const parts = text.split(/(```[\s\S]*?```|~~~[\s\S]*?~~~)/g)
  const out = parts.map((chunk) => {
    if (chunk.startsWith('```') || chunk.startsWith('~~~')) return chunk

    // raw HTML <img> referencing a local asset -> markdown image
    chunk = chunk.replace(
      /<img\b((?:[^>"']|"[^"]*"|'[^']*')*)>/g,
      (m, attrs) => {
        const srcM = attrs.match(/\bsrc="(?:\.\/)?assets\/([^"\s]+)"/)
        if (!srcM) return m
        if (!copyAsset(cat, `assets/${srcM[1]}`)) return m
        const altM = attrs.match(/\balt="([^"]*)"/)
        const alt = altM ? altM[1].replace(/[[\]"<>]/g, ' ').trim() : ''
        return `![${alt}](/content/${cat}/${srcM[1]})`
      }
    )

    // markdown images with relative asset paths -> site-absolute /content/ URLs
    chunk = chunk.replace(
      /(!\[[^\]]*\]\()(?:\.\/)?assets\/([^)\s]+)(\))/g,
      (m, pre, file, post) => {
        if (!copyAsset(cat, `assets/${file}`)) return m
        return `${pre}/content/${cat}/${file}${post}`
      }
    )

    // GitHub-style relative case links -> router links
    // same folder: [Tickety](tickety.md) | cross folder: [Tickety](../path_cancel/tickety.md)
    chunk = chunk.replace(
      /(?<!!)\]\((?:\.\.\/([A-Za-z0-9_-]+)\/|\.\/)?([A-Za-z0-9_.-]+\.md)(#[A-Za-z0-9_-]*)?\)/g,
      (m, targetCat, file, anchor) => {
        const c = targetCat || cat
        if (!catSet.has(c)) {
          warn(`[${cat}] unresolved relative link: ${m.slice(2, -1)}`)
          return m
        }
        if (file.toLowerCase() === 'readme.md') {
          return `](/c/${c})`
        }
        if (fs.existsSync(path.join(repoRoot, c, file))) {
          return `](/c/${c}/${file.replace(/\.md$/, '')}${anchor || ''})`
        }
        warn(`[${cat}] unresolved relative link: ${m.slice(2, -1)}`)
        return m
      }
    )

    // cross-writeup links like [Tickety](/path_cancel/tickety.md) -> router links
    chunk = chunk.replace(
      /\]\((\/[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+\.md)\)/g,
      (m, p) => {
        const [c, file] = p.replace(/^\//, '').split('/')
        if (catSet.has(c)) return `](/c/${c}/${file.replace(/\.md$/, '')})`
        warn(`[${cat}] unresolved cross-link: ${p}`)
        return m
      }
    )

    return chunk
  })
  return out.join('')
}

function renderMarkdown(cat, text) {
  let html = md.render(preprocess(cat, text))
  // bare GitHub user-attachment URLs on their own line -> video embeds
  html = html.replace(
    /<p>(https:\/\/github\.com\/user-attachments\/assets\/[A-Za-z0-9-]+)<\/p>/g,
    '<video controls preload="metadata" src="$1"></video>'
  )
  return html
}

function parseLinks(line) {
  return [...line.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)]
    .filter((m) => /^https?:\/\//.test(m[2]))
    .map((m) => ({ label: m[1], url: m[2] }))
}

// Videos follow the <slug>N naming convention (e.g. koya4.mp4): sorted
// naturally, they are wired to the writeup's GitHub user-attachments video
// embeds in document order. No config needed.
function findLocalVideos(cat, slug) {
  let files = []
  try {
    files = fs.readdirSync(path.join(repoRoot, cat, 'assets'))
  } catch {
    return []
  }
  const safeSlug = slug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const pattern = new RegExp(`^${safeSlug}[0-9._-]*\\.(mp4|webm|mov)$`, 'i')
  return files
    .filter((f) => pattern.test(f))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
}

function applyVideoOverride(cat, slug, html) {
  const videos = findLocalVideos(cat, slug)
  if (!videos.length) return html
  const embeds = (html.match(/<video\b[^>]*\bsrc="https:\/\/github\.com\/user-attachments\//g) || []).length
  if (embeds !== videos.length) {
    warn(`[${cat}/${slug}] ${videos.length} local video file(s) for ${embeds} video embed(s)`)
  }
  let i = 0
  return html.replace(
    /(<video\b[^>]*\bsrc=")https:\/\/github\.com\/user-attachments\/[^"]+(")/g,
    (m, pre, post) => {
      if (i >= videos.length) return m
      const file = videos[i++]
      if (!copyAsset(cat, `assets/${file}`)) return m
      return `${pre}/content/${cat}/${file}${post}`
    }
  )
}

let iconFiles = {}
try {
  for (const f of fs.readdirSync(path.join(siteDir, 'public', 'icons'))) {
    iconFiles[f.replace(/\.[^.]+$/, '')] = `/icons/${f}`
  }
} catch {}

function parseWriteup(cat, file) {
  const raw = fs.readFileSync(path.join(repoRoot, cat, file), 'utf8')
  const lines = raw.split(/\r?\n/)

  let title = null
  let fixedOn = null
  let links = []
  const skip = new Set()

  for (let i = 0; i < Math.min(lines.length, 8); i++) {
    const l = lines[i].trim()
    if (title === null && /^##\s+/.test(l)) {
      title = l.replace(/^##\s+/, '').trim()
      skip.add(i)
    } else if (fixedOn === null && /^\*Fixed on:\s*(.+?)\*\s*$/.test(l)) {
      fixedOn = l.match(/^\*Fixed on:\s*(.+?)\*\s*$/)[1].trim()
      skip.add(i)
    } else if (links.length === 0 && l.startsWith('[') && l.includes('](http')) {
      links = parseLinks(l)
      skip.add(i)
    }
  }

  if (title === null) {
    const fallback = titles[`${cat}/${file.replace(/\.md$/, '')}`]
    if (fallback) title = fallback
    else warn(`[${cat}/${file}] no "## " title found`)
  }

  let severity = null
  if (lines[0] && /^<!-- P([1-5]) -->$/.test(lines[0].trim())) {
    severity = `P${lines[0].trim().match(/^<!-- P([1-5]) -->$/)[1]}`
    skip.add(0)
  }

  const body = lines
    .filter((_, i) => !skip.has(i))
    .join('\n')
    .replace(/^\s*\n+/, '')
    .trimEnd()

  return {
    slug: file.replace(/\.md$/, ''),
    title: title || file.replace(/\.md$/, ''),
    fixedOn,
    severity,
    links,
    html: renderMarkdown(cat, body)
  }
}

function parseReadme(cat) {
  const file = path.join(repoRoot, cat, 'README.md')
  if (!fs.existsSync(file)) {
    warn(`[${cat}] no README.md`)
    return { intro: '', html: '' }
  }
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/)

  // find first prose paragraph (skip blanks, images, link-only lines)
  let intro = ''
  for (let i = 0; i < lines.length && !intro; i++) {
    const l = lines[i].trim()
    if (!l || l.startsWith('![') || l.startsWith('```')) continue
    let block = []
    for (let j = i; j < lines.length && lines[j].trim(); j++) block.push(lines[j])
    const text = block
      .join(' ')
      .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/[*`_]/g, '')
      .trim()
    if (text) intro = text
  }

  const body = lines
    .filter((l) => !/^#\s+/.test(l.trim()))
    .join('\n')
    .trim()

  return { intro, html: renderMarkdown(cat, body) }
}

let totalWriteups = 0
const catData = categories.map((cat) => {
  const { intro: readmeIntro, html: readmeHtml } = parseReadme(cat)
  const files = fs
    .readdirSync(path.join(repoRoot, cat))
    .filter((f) => f.endsWith('.md') && f !== 'README.md')
    .sort()
  const writeups = files.map((f) => {
    const w = parseWriteup(cat, f)
    return {
      ...w,
      html: applyVideoOverride(cat, w.slug, w.html),
      name: names[w.slug] || w.slug,
      icon: iconFiles[w.slug] || null
    }
  })
  totalWriteups += writeups.length
  return {
    id: cat,
    name: categoryNames[cat] || cat.replace(/_/g, ' '),
    intro: summaries[cat] || readmeIntro,
    readmeHtml,
    writeups
  }
})

const data = {
  generatedAt: new Date().toISOString(),
  meta: metaCfg,
  contact: { discordInvite: contact.discordInvite || '' },
  stats: { categories: categories.length, writeups: totalWriteups },
  categories: catData
}

fs.mkdirSync(path.dirname(outJson), { recursive: true })
fs.writeFileSync(outJson, JSON.stringify(data))

const pock = path.join(repoRoot, 'pock.gif')
if (fs.existsSync(pock)) fs.copyFileSync(pock, path.join(siteDir, 'public', 'pock.gif'))

if (warnings.length) {
  console.warn(`build-content warnings (${warnings.length}):`)
  for (const w of warnings) console.warn(`  - ${w}`)
}
console.log(
  `content: ${data.stats.writeups} writeups across ${data.stats.categories} categories -> ${path.relative(repoRoot, outJson)}`
)
