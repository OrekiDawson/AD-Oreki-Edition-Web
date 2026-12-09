import { readFileSync, readdirSync, writeFileSync } from "node:fs"
import path from "node:path"

const output = process.argv[2] || "public"
const aliasRefresh = /<meta http-equiv="refresh" content="0; url=[^"<>]+">/
const aliasCanonical = /<link rel="canonical" href="[^"<>]+">/
const noIndex = '<meta name="robots" content="noindex">'
const redirect = `<script>
const target = new URL(document.querySelector('link[rel="canonical"]').href)
if (target.origin === location.origin) {
  target.hash = location.hash || target.hash
  location.replace(target.href)
}
</script>`

let aliases = 0
for (const entry of readdirSync(output, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !entry.name.endsWith(".html")) continue
  const file = path.join(entry.parentPath, entry.name)
  const html = readFileSync(file, "utf8")
  if (!html.includes(noIndex) || !aliasCanonical.test(html) || !aliasRefresh.test(html)) continue
  if (!html.includes(redirect)) {
    writeFileSync(file, html.replace(aliasRefresh, meta => `${redirect}\n<noscript>${meta}</noscript>`))
  }
  aliases++
}
if (!aliases) throw new Error("Quartz 未生成可识别的旧地址跳转页")
console.log(`保留了 ${aliases} 个旧地址的书签片段`)
