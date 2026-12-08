# R102-P0-01：dsh-feng-gu 峰谷日历修复与上游 PR

状态：PASS（PR 已提交，未合并）
日期：2026-11-12

## Bug

- 原实现按每日固定时间窗判断，周末/法定节假日误判为高峰；
- 周五晚倒计时指向周六 09:00；连续假期、跨月/跨年错误。

## 修复

- 新增 src/client/calendar.ts：Asia/Shanghai 工作日/周末/节假日与下一次切换；
- 高峰仅限非节假日周一至周五 09:00–12:00、14:00–18:00；调休周末全天低谷；
- 2027 节假日按国务院 2026-11-05 通知；2026 已结束不收录；未知年份 calendarKnown=false；
- 详情面板增加「假期日历」状态；保留原 UI。
- 提交：e8e8bde（分支 fix/peak-valley-calendar）
- PR：https://github.com/KeqingMoe/dsh-feng-gu/pull/4
- 测试：typecheck、build、smoke 19/19 PASS
- 本地：已装入 DSH web profile（file: 方式，可回退），服务 bundle rev b48b7e2599e7，已安装包 smoke 19/19

## 待补

- DSH Web UI 最终视觉检查（徽章/详情/倒计时）后更新 PR 评论；
- PR 是否合并单独跟踪，不得把“已提交”当“已合并”。
