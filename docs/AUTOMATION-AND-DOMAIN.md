# 自动部署、性能和域名接入

## 自动部署实现

`.github/workflows/deploy.yml`：仅 main 推送或 main 手动触发时执行；开发分支和 PR 不部署。串行部署避免互相覆盖。

执行顺序：检查凭据 → npm ci → lint → 单元测试 → OpenNext build → 发布同一构建 → 比对公开 BUILD_ID 与本次构建 → 路由和完整内链验收 → 保存结果。

GitHub 仓库变量 `CLOUDFLARE_ACCOUNT_ID` 已配置；仓库 Secret `CLOUDFLARE_API_TOKEN` 等待用户直接在 GitHub 保存。它需要指定 Cloudflare 账户的 Workers Scripts Edit 和 Account Settings Read，不需要 DNS 或邮箱权限。真实凭据不进入源码或聊天。

工作流尚在开发分支。配置凭据、合并至 main 并完成一次自动发布后，才能把“git push 自动上线”标记为完成。公开预览继续保持 noindex 和业务服务关闭。

## 可重复性能基线

`.github/workflows/performance.yml` 在 GitHub Linux runner 使用 Lighthouse 13.3.0，对首页、定价和知识页的手机/桌面配置各跑三次。保留 18 份 HTML/JSON 与聚合摘要，记录线上 BUILD_ID，比较各组三次中位数。

结果属于模拟实验室测试；不能等同真实访客 Core Web Vitals，也不能宣称欧洲/美国各地均已测量。当前 noindex 会影响 SEO 可索引性评分，这是预览策略，不应为刷分提前开放索引。

## DNS 只读检查

2026-09-07，本机解析：

- NS：launch1.spaceship.net / launch2.spaceship.net。
- A：54.149.79.189 / 34.216.117.25。
- 本次查询没有返回 MX 记录。

这说明域名 DNS 尚未转到 Cloudflare；此结果不等于已经核对所有 TXT、CAA、子域或注册商配置。变更前应导出现有完整区域记录，确认有无其他业务。

准备顺序：在 Cloudflare 添加 fitrooted.com → 保留需要的现有记录 → 获取该区域实际分配的两条 NS → 经用户确认后在 Spaceship 更新 → 等 Cloudflare 显示 Active → 将 fitrooted.com 绑定 fitrooted-web Worker → 检查 HTTPS、证书和 www 统一跳转。

不得猜测 Cloudflare NS；不得把 Workers 网址填写成 DNS 的 IP 地址。域名绑定不意味着开放索引或真实交易。

## 邮箱

已确认方案：hello@fitrooted.com 转发到用户指定的现有 Gmail 地址。目标地址属于运营配置，不写入公开页面或仓库。

等待 Cloudflare 区域 Active，再创建/验证目标邮箱并配置 Email Routing 的实际 MX/TXT。验证邮件由用户本人确认。需真实外部收信测试；Email Routing 不等于具备域名发信能力，正式发信服务和 SPF/DKIM/DMARC 的一致配置另行处理。

## 数据追踪

尚未配置分析平台或产生收数回执。这项不能从性能测试或访问成功推导完成。正式域名接通后配置站点归属与分析服务；仅发送允许的页面/事件字段，不发送聊天、健康信息、搜索内容或 URL 中的身份参数。
