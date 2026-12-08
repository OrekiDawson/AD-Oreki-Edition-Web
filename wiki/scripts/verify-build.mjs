#!/usr/bin/env node
// 构建产物检查：双专区 / Quartz 原生搜索 / 中文类目 / 内部归档隔离 / 旧 URL / 草稿隔离
import fs from "node:fs"
import path from "node:path"

const PUB = "public"
let failed = 0
const fail = (m) => {
  failed += 1
  console.error("FAIL " + m)
}
const exists = (p) => fs.existsSync(path.join(PUB, p))
const pageExists = (slug) => exists(slug + ".html") || exists(path.join(slug, "index.html"))
const publicRouteFromUrl = (value) => {
  const pathname = new URL(value.trim()).pathname
  try { return decodeURI(pathname).replace(/\/+$/, "") || "/" }
  catch { return pathname.replace(/\/+$/, "") || "/" }
}

function walkSource(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name)
    return e.isDirectory() ? walkSource(p) : [p]
  })
}
const archivedRoutes = walkSource("content")
  .filter((file) => file.endsWith(".md"))
  .filter((file) => /^archive:\s*(?:true|"true"|'true')\s*(?:#.*)?$/mi.test(fs.readFileSync(file, "utf8")))
  .map((file) => {
    const rel = path.relative("content", file).replaceAll("\\", "/").replace(/\.md$/, "")
    if (rel === "index") return "/"
    return "/" + (rel.endsWith("/index") ? rel.slice(0, -6) : rel)
  })

if (!exists("index.html")) fail("缺少 public/index.html")
if (!fs.existsSync(path.join(PUB, "static"))) fail("缺少 public/static")
if (!fs.existsSync(path.join(PUB, "static", "contentIndex.json")))
  fail("缺少搜索索引 static/contentIndex.json")

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name)
    return e.isDirectory() ? walk(p) : [p]
  })
}
const htmlFiles = fs.existsSync(PUB) ? walk(PUB).filter((f) => f.endsWith(".html")) : []
if (htmlFiles.length < 15) fail("HTML 页面数不足: " + htmlFiles.length)

// ContentMeta 仅允许日期 <time> 段，不依赖 locale 的阅读时间文案。
let datedMetadata = 0
for (const file of htmlFiles) {
  const html = fs.readFileSync(file, "utf8")
  for (const [, body] of html.matchAll(/<p\b[^>]*\bclass\s*=\s*["'][^"']*\bcontent-meta\b[^"']*["'][^>]*>([\s\S]*?)<\/p>/gi)) {
    const dates = body.match(/<time\b[^>]*>[\s\S]*?<\/time>/gi) || []
    if (dates.length) datedMetadata += 1
    const remainder = body.replace(/<time\b[^>]*>[\s\S]*?<\/time>/gi, "").trim()
    if (remainder) fail("正文元数据含日期之外的内容: " + file)
  }
}
if (!datedMetadata) fail("未检测到日期元数据，ContentMeta 检查可能失效")

// 所有正式目录入口必须保留正文和 URL，但不输出 Quartz 自动追加的笔记列表。
for (const file of walkSource("content").filter((file) => path.basename(file) === "index.md")) {
  if (file.split(path.sep).includes("ai-drafts")) continue
  const source = fs.readFileSync(file, "utf8")
  if (/^archive:\s*(?:true|"true"|'true')\s*(?:#.*)?$/mi.test(source)) continue
  const rel = path.relative("content", file).replace(/\.md$/, ".html")
  const target = path.join(PUB, rel)
  if (!fs.existsSync(target)) {
    fail("正式分类入口未生成: " + rel)
    continue
  }
  const html = fs.readFileSync(target, "utf8")
  if (!/<article\b/i.test(html)) fail("正式分类缺少正文: " + rel)
  if (rel !== "index.html") {
    if (!/<h1\b[^>]*class=["'][^"']*\barticle-title\b[^"']*["'][^>]*>[^<]+<\/h1>/i.test(html))
      fail("正式分类缺少标题: " + rel)
    if (!/<[a-z][^>]*\bclass=["'][^"']*\bbreadcrumb-container\b[^"']*["']/i.test(html))
      fail("正式分类缺少面包屑: " + rel)
  }
  if (/\bclass\s*=\s*["'][^"']*\bpage-listing\b[^"']*["']/i.test(html))
    fail("分类页面仍输出自动笔记列表: " + rel)
}

// 未审核 AI 草稿不得进入公开 HTML 或 Quartz 内建搜索。
if (htmlFiles.some((file) => file.includes(path.sep + "ai-drafts" + path.sep))) {
  fail("未审核 AI 草稿被输出成公开 HTML 页面")
}
try {
  const index = JSON.parse(fs.readFileSync(path.join(PUB, "static/contentIndex.json"), "utf8"))
  if (!index || typeof index !== "object" || Array.isArray(index))
    throw new Error("搜索索引结构无效")
  for (const [slug, entry] of Object.entries(index)) {
    if (slug.includes("ai-drafts") || String(entry?.title ?? "").startsWith("AI 草稿：")) {
      fail("未审草稿出现在 Quartz 搜索索引中: " + slug)
    }
    const route = "/" + slug.replace(/^\/+/, "").replace(/(?:^|\/)index$/, "").replace(/\/+$/, "")
    if (archivedRoutes.includes(route) || archivedRoutes.includes(route + "/"))
      fail("归档页面出现在 Quartz 搜索索引中: " + route)
  }
} catch (error) {
  fail("无法可靠校验 Quartz 搜索索引: " + error.message)
}

for (const route of archivedRoutes) {
  if (pageExists(route.replace(/^\//, ""))) fail("归档页面仍生成公开 HTML: " + route)
}
for (const file of [path.join(PUB, "sitemap.xml"), path.join(PUB, "index.xml"), path.join(PUB, "rss.xml")]) {
  if (!fs.existsSync(file)) continue
  const xml = fs.readFileSync(file, "utf8")
  const routes = new Set([...xml.matchAll(/<(loc|link|guid)(?:\s[^>]*)?>([^<]+)<\/\1>/gi)].flatMap(([, , url]) => {
    try { return [publicRouteFromUrl(url)] }
    catch { return [] }
  }))
  for (const route of archivedRoutes)
    if (routes.has(route)) fail("归档页面仍出现在公开站点索引: " + route + " -> " + path.basename(file))
}

const home = fs.readFileSync(path.join(PUB, "index.html"), "utf8")
for (const term of ["玩家专区", "开发者专区", "知识库规则", "玩法机制"]) {
  if (!home.includes(term)) fail("首页缺少文案: " + term)
}
for (const href of [
  "https://wiki.oreki.net/player/",
  "https://wiki.oreki.net/developer/",
  "https://wiki.oreki.net/wiki-rules",
  "https://wiki.oreki.net/copyright",
]) {
  if (!home.includes('href="' + href + '"') && !home.includes("href='" + href + "'")) {
    fail("首页页脚缺少关键链接: " + href)
  }
}

// 规则页、版权页、游戏总览、类目页
for (const slug of ["wiki-rules", "copyright", "antimatter-dimensions"]) {
  if (!pageExists(slug)) fail("缺少页面 /" + slug)
}
for (const slug of [
  "player",
  "developer",
  "player/getting-started",
  "developer/ai-summaries",
  "developer/evidence",
]) {
  if (!pageExists(slug)) fail("缺少双专区页面: /" + slug)
}
// 类目显示名必须是中文（由各目录 index.md 的 title 提供）
const CATEGORY_TITLES = {
  "player/getting-started": "开始游玩",
  "player/gameplay": "玩法机制",
  "player/original": "原版译文",
  "player/mods": "MOD 介绍",
  "player/download-and-version": "下载与版本",
  "player/faq": "玩家常见问题",
  "developer/architecture": "架构",
  "developer/reverse-engineering": "逆向与语义映射",
  "developer/build": "构建与交付",
  "developer/current": "当前状态",
  "developer/troubleshooting": "故障排查",
  "developer/references": "参考资料",
  "developer/evidence": "运行证据索引",
  "developer/ai-summaries": "AI Summary 索引",
}
for (const [dir, title] of Object.entries(CATEGORY_TITLES)) {
  const file = path.join(PUB, dir, "index.html")
  if (!fs.existsSync(file)) {
    fail("缺少类目页 /" + dir + "/")
    continue
  }
  if (!fs.readFileSync(file, "utf8").includes(title))
    fail("类目页 /" + dir + "/ 未显示中文类目名: " + title)
}

// 内部历史归档不得进入 Pages 构建产物。
// 仅允许历史目录的精确入口重定向；历史报告仍不得发布。
const historyIndex = path.join(PUB, "developer/history/index.html")
const historyEntries = htmlFiles.filter((f) =>
  f.includes(`${path.sep}developer${path.sep}history${path.sep}`) && f !== historyIndex,
)
if (historyEntries.length > 0) fail("内部历史归档进入公开构建产物: " + historyEntries.length)
if (!fs.existsSync(historyIndex)) fail("历史目录末尾斜杠入口缺少兼容重定向")
else {
  const html = fs.readFileSync(historyIndex, "utf8")
  const redirect = html.match(/<meta\b[^>]*http-equiv=["']refresh["'][^>]*content=["']0;\s*url=([^"']+)["']/i)?.[1]
  try {
    if (!redirect || new URL(redirect, "https://wiki.oreki.net/developer/history/").pathname.replace(/\/+$/, "") !== "/developer"
        || /<article\b/i.test(html) || !/<meta\b[^>]*name=["']robots["'][^>]*content=["']noindex["']/i.test(html))
      fail("历史目录入口不是到开发者专区的纯重定向")
  } catch { fail("历史目录入口重定向无效") }
}

// 旧 URL 兼容：旧入口不再作为正文目录，但规范页 alias 必须生成直接重定向。
const LEGACY_URLS = [
  "history",
  "developer/history",
  "gameplay",
  "original",
  "architecture",
  "reverse-engineering",
  "build",
  "current",
  "troubleshooting",
  "references",
  "getting-started",
  "architecture/android",
  "architecture/kotlin-runtime",
  "architecture/web",
  "architecture/directory-migration",
  "reverse-engineering/dex-abi",
  "build/agp",
  "build/ci-cd",
  "build/r8",
  "build/signature-backfill",
  "build/build-mod-retirement",
  "gameplay/automation",
  "gameplay/challenges",
  "gameplay/saves",
  "gameplay/stage-gates",
  "current/project-status",
  "current/release-status",
  "current/known-issues",
  "developer/current/known-issues",
  "getting-started/editorial-guidelines",
  "getting-started/how-to-use",
  "getting-started/project-overview",
  "references/source-index",
  "references/terminology",
  "troubleshooting/coroutine-abi",
  "troubleshooting/save-compatibility",
  "player/gameplay/autosave",
  "player/gameplay/save-compatibility",
  "player/gameplay/progression-infinity-eternity",
  "gameplay/progression-infinity-eternity",
  "player/gameplay/reality-time-studies",
  "gameplay/reality-time-studies",
  "player/faq/automation-and-unlocks",
  "player/faq/automation-and-saves",
  "faq/automation-and-saves",
  "player/faq/saves-and-compatibility",
  "faq/saves-and-compatibility",
  "player/gameplay/mod-changes",
  "gameplay/mod-changes",
  "player/gameplay/challenge-troubleshooting",
  "gameplay/challenge-troubleshooting",
  "player/faq/progression",
  "faq/progression",
  "player/faq/platform-and-version",
  "faq/platform",
]
for (const slug of LEGACY_URLS) {
  const aliasFile = path.join(PUB, slug + ".html")
  if (!fs.existsSync(aliasFile)) fail("旧 URL alias 重定向丢失: /" + slug)
  else if (!fs.readFileSync(aliasFile, "utf8").includes('http-equiv="refresh"')) {
    fail("旧 URL 未生成直接重定向: /" + slug)
  }
}

const LEGACY_URL_TARGETS = {
  history: "developer",
  "developer/history": "developer",
  gameplay: "player/gameplay",
  original: "player/original",
  "getting-started": "player/getting-started",
  architecture: "developer/architecture",
  "reverse-engineering": "developer/reverse-engineering",
  build: "developer/build",
  current: "developer/current",
  troubleshooting: "developer/troubleshooting",
  references: "developer/references",
  "architecture/android": "developer/architecture/android",
  "architecture/kotlin-runtime": "developer/architecture/kotlin-runtime",
  "architecture/web": "developer/architecture/web",
  "architecture/directory-migration": "developer/architecture/directory-migration",
  "reverse-engineering/dex-abi": "developer/reverse-engineering/dex-abi",
  "build/agp": "developer/build/agp",
  "build/ci-cd": "developer/build/ci-cd",
  "build/r8": "developer/build/r8",
  "build/signature-backfill": "developer/build/signature-backfill",
  "build/build-mod-retirement": "developer/build/build-mod-retirement",
  "gameplay/automation": "player/gameplay/automation",
  "gameplay/challenges": "player/gameplay/challenges",
  "gameplay/saves": "player/gameplay/saves",
  "gameplay/stage-gates": "player/gameplay/stage-gates",
  "current/project-status": "developer/current/project-status",
  "current/release-status": "developer/current/release-status",
  "current/known-issues": "developer/architecture/scheduler-state-machine",
  "developer/current/known-issues": "developer/architecture/scheduler-state-machine",
  "getting-started/editorial-guidelines": "developer/editorial-guidelines",
  "getting-started/how-to-use": "how-to-use",
  "getting-started/project-overview": "developer/project-overview",
  "references/source-index": "developer/references/source-index",
  "references/terminology": "player/terminology",
  "troubleshooting/coroutine-abi": "developer/troubleshooting/coroutine-abi",
  "troubleshooting/save-compatibility": "developer/troubleshooting/save-compatibility",
  "player/gameplay/autosave": "player/gameplay/saves",
  "player/gameplay/save-compatibility": "player/gameplay/saves",
  "player/gameplay/progression-infinity-eternity": "player/gameplay/stage-progression",
  "gameplay/progression-infinity-eternity": "player/gameplay/stage-progression",
  "player/gameplay/reality-time-studies": "player/gameplay/time-studies",
  "gameplay/reality-time-studies": "player/gameplay/time-studies",
  "player/faq/automation-and-unlocks": "player/gameplay/automation",
  "player/faq/automation-and-saves": "player/gameplay/automation",
  "faq/automation-and-saves": "player/gameplay/automation",
  "player/faq/saves-and-compatibility": "player/gameplay/saves",
  "faq/saves-and-compatibility": "player/gameplay/saves",
  "player/gameplay/mod-changes": "player/gameplay/original-vs-mod",
  "gameplay/mod-changes": "player/gameplay/original-vs-mod",
  "player/gameplay/challenge-troubleshooting": "player/gameplay/challenges",
  "gameplay/challenge-troubleshooting": "player/gameplay/challenges",
  "player/faq/progression": "player/gameplay/stage-gates",
  "faq/progression": "player/gameplay/stage-gates",
  "player/faq/platform-and-version": "player/faq",
  "faq/platform": "player/faq",
}
for (const [legacy, target] of Object.entries(LEGACY_URL_TARGETS)) {
  const aliasFile = path.join(PUB, legacy + ".html")
  if (!fs.existsSync(aliasFile)) continue
  const html = fs.readFileSync(aliasFile, "utf8")
  if (!html.includes(target) || !html.includes('http-equiv="refresh"')) {
    fail("旧页面兼容目标错误: /" + legacy + " -> /" + target)
  }
}

// 新增主题条目
for (const slug of [
  "player/index",
  "developer/index",
  "developer/architecture/parity",
  "developer/build/apk-signing",
  "player/gameplay/stage-progression",
  "player/gameplay/time-studies",
  "player/gameplay/celestials",
  "player/gameplay/original-vs-mod",
  "player/original/index",
  "player/original/ow-infinity",
  "player/original/ow-dimensions",
  "player/original/ow-replicanti",
  "player/original/ow-eternity",
  "player/original/ow-break-infinity",
  "player/original/ow-time-dimensions",
  "player/original/ow-eternity-challenges",
  "player/original/ow-dilation",
]) {
  if (!pageExists(slug)) fail("缺少新增主题条目: /" + slug)
}

// 原版翻译专区：类目页与译文必须显示 CC BY-SA 4.0 与来源说明
if (fs.existsSync(path.join(PUB, "player", "original", "index.html"))) {
  const originalIndex = fs.readFileSync(path.join(PUB, "player", "original", "index.html"), "utf8")
  if (!originalIndex.includes("CC BY-SA 4.0")) fail("原版翻译专区首页缺少 CC BY-SA 4.0 说明")
  if (!originalIndex.includes("来源")) fail("原版翻译专区首页缺少来源说明")
}
for (const rel of ["player/original/ow-infinity.html", "player/original/ow-dimensions.html"]) {
  const full = path.join(PUB, rel)
  if (!fs.existsSync(full)) {
    fail("缺少翻译页: " + rel)
    continue
  }
  const html = fs.readFileSync(full, "utf8")
  if (!html.includes("来源与许可")) fail("翻译页缺少来源与许可块: " + rel)
  if (!html.includes("antimatterdimensions.wiki.gg")) fail("翻译页缺少原文链接: " + rel)
}

// 旧目录页不再公开为正文目录；上面的 alias 检查负责确认它们直接跳转到规范专区。

// AI Summary 仅允许在开发者专区公开，并须默认折叠、带审核标识。
const aiSummary = path.join(PUB, "developer", "ai-summaries", "index.html")
if (fs.existsSync(aiSummary)) {
  const html = fs.readFileSync(aiSummary, "utf8")
  if (!html.includes("已审核摘要") || !html.includes("<details")) {
    fail("AI Summary 索引缺少审核标识或默认折叠结构")
  }
}

// 旧兼容 stub、AI 草稿均不得进入 Quartz 搜索索引。
const contentIndexPath = path.join(PUB, "static/contentIndex.json")
if (fs.existsSync(contentIndexPath)) {
  const searchIndex = JSON.parse(fs.readFileSync(contentIndexPath, "utf8"))
  const keys = Object.keys(searchIndex)
  if (!keys.some((key) => key === "player" || key.startsWith("player/"))) {
    fail("Quartz 搜索索引缺少玩家专区")
  }
  if (!keys.some((key) => key === "developer" || key.startsWith("developer/"))) {
    fail("Quartz 搜索索引缺少开发者专区")
  }
  for (const retired of ["player/gameplay/progression-infinity-eternity", "player/gameplay/reality-time-studies", "player/faq/automation-and-unlocks", "player/faq/saves-and-compatibility", "player/gameplay/mod-changes", "player/gameplay/challenge-troubleshooting", "player/faq/progression", "player/faq/platform-and-version", "developer/current/known-issues"]) {
    if (keys.includes(retired)) fail("合并后的旧入口仍在搜索索引: " + retired)
  }
  for (const legacy of ["gameplay", "original", "architecture", "history"]) {
    if (keys.some((key) => key === legacy || key.startsWith(legacy + "/"))) {
      fail("旧兼容目录仍出现在搜索索引: /" + legacy + "/")
    }
  }
}

if (failed > 0) {
  console.error("构建产物检查未通过: " + failed)
  process.exit(1)
}
console.log(
  "OK 构建产物检查通过: " +
    htmlFiles.length +
    " 个 HTML 页面；类目中文名、内部归档隔离、旧 URL 与新条目均通过",
)
