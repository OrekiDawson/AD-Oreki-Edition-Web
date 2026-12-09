def job($name):
  [.jobs[] | select(.name == $name)] | if length == 1 then .[0] else error("缺失或重复的作业：\($name)") end;

job("Node checks") as $node |
job("Mobile Chromium smoke") as $browser |
($node.steps // [] | any(.name == "变更与 Web 游戏无关，无需 Web 发布" and .conclusion == "success")) as $non_web |
if $node.conclusion != "success" then error("Node checks 未通过")
elif $non_web and $browser.conclusion == "skipped" then "non-web"
elif ($non_web | not) and $browser.conclusion == "success" then "web"
else error("Web CI 缺少有效浏览器结果或非 Web 分流凭据")
end
