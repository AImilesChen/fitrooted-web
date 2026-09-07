# FitRooted 前端交付与下游交接

## 当前结论

状态：b1cab61 前端预览已于 2026-09-07 推送 GitHub 并发布至 https://fitrooted-web.chenminjian08.workers.dev 。本轮新改动在 codex/frontend-completion 分支，尚未发布。真实业务、内容审校与分析上报未完成。详见 NEXT-PHASE.md；下文原验收清单为首版历史记录。

## 关键输入

- 完整产品 PRD：上级目录 `FitRooted-完整产品PRD-v2.0-2026-09-06.md`。
- 正式视觉：上级目录 `FitRooted-站点设计交付包-v2.0`，直接迁移其照片、字体、配色和布局。
- 用户确认本阶段没有后端 API、审校文章或成品 PDF，先完成前端与接口边界。

## 交付物

- 独立 `fitrooted-web` 工程，Next.js App Router、OpenNext Workers 配置及 Linux CI 检查。
- 首页、知识分类与问题布局、资料包、AI介绍、定价、方法论、来源、法律草稿、联系、登录不可用状态、404。
- 正式会员/后台路由由服务端拦截；`/preview/app` 和 `/preview/admin/content` 等为明确标注的禁用控件布局，没有真实账号或记录。
- `docs/API-CONTRACT.md`：鉴权、支付、AI、下载和数据接口的后端接入边界。
- `docs/RELEASE-CHECKLIST.md`：公开发布前所需条件。

## 验收清单

- 已删除原型中的模拟登录、模拟付款、脚本 AI 回复、假保存和假客服受理成功。
- 无 Lorem/TODO/href=# 空跳转；唯一片段链接是可访问性 Skip to content。
- title/meta/OG/canonical 已设置；首页使用 WebSite schema，不编造评价和商品销售状态。
- 全部 noindex，robots 暂时禁止抓取，sitemap 不收录草稿。
- 关键事件命名统一记录于接口文档，但无线上真实上报，不能算分析闭环完成。
- 不能把 secret 写到前端；没有密钥、生产账号或假基础设施 ID。
- `npm run lint` 通过，0 错误；4 条合同单元测试通过。
- Next.js 16.3.4 生产构建和 TypeScript 检查通过。
- OpenNext 1.20.6 Workers 构建通过；Wrangler dry-run 通过，Worker gzip 约 1 MB。
- Node 生产服务和本地 Workers 运行时各自通过 45 路由 HTTP 测试：页面状态、私有路由重定向、未知路径 404、法律旧地址 308、noindex、空 sitemap、搜索长度校验、401/503 接口边界。
- 浏览器检查：1440×1000 与 390×844；首页、定价、聊天布局无整页横向溢出；手机导航、知识主题筛选和无结果状态可操作；所检查页面未出现控制台 error/warn。
- 截图位于 `docs/screenshots`；截图是视口验收图，不宣称全页长图。
- 已修复：中断安装残留的编译器文件；Windows 预览锁定构建目录；桌面/手机聊天输入区排版。
- Windows 的 OpenNext 官方兼容性提示仍存在；本机打包和运行测试已过，同时保留 Linux CI。CI 本身尚未在 GitHub 执行。

## 下游交接

下一阶段：完成本地 UI 验收，接入后端与审校内容，再做发布评审。

需要用户提供 GitHub 仓库链接；Cloudflare 通过本机登录，不向聊天发送 Token。生产域名绑定和公开发布需要在可验收结果就绪后确认。不要把禁用 UI 预览当作已完成的会员功能，也不要仅因部署成功就开放付款或索引。
