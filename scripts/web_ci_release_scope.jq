def job($name):
  [.jobs[] | select(.name == $name)] | if length == 1 then .[0] else error("缺失或重复的作业：\($name)") end;

job("Node checks") as $node |
job("Mobile Chromium smoke") as $browser |
($node.steps // [] | any(.name == "仅 Wiki 变更，无需 Web 发布" and .conclusion == "success")) as $wiki_only |
if $node.conclusion != "success" then error("Node checks 未通过")
elif $wiki_only and $browser.conclusion == "skipped" then "wiki-only"
elif ($wiki_only | not) and $browser.conclusion == "success" then "web"
else error("Web CI 缺少有效浏览器结果或 Wiki 分流凭据")
end
