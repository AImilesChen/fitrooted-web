# FitRooted 功能实施状态 — 2026-09-07

## 当前结论

本轮新增代码保存在本地，尚未部署。正式站点不能据本报告宣称已具备会员、AI 或付费交付能力。支付保持关闭，noindex 保留。

## 已实现的本地功能

- Google OAuth 服务端流程：state、PKCE、nonce、签名校验、数据库会话、退出登录。
- 会员偏好保存：经验、可用器材、可用时间；不收集体重、疾病或其他健康档案。
- 每周活动安排的确认、保存、删除；活动记录及七天算术汇总。
- AI 服务端接口、DeepSeek 适配器、试用额度预留、重复请求处理、账号隔离、来源限制与输入/输出检查。
- 用户数据导出、账号删除、AI 处理同意与撤回。
- 五篇英文免费阅读草稿及八页免费 PDF 样张，来源说明见 CONTENT-EVIDENCE.md。

这些功能不是完整 PRD 的完成声明：活动安排目前是习惯整理模板，不是完整训练课程；每周汇总不是 AI 复盘；免费 PDF 样张不是付费资料包。

## 本地验证

- 23 项自动测试通过，包括跨账号隔离、写入保护、额度并发预留、删除级联及无来源时不调用 AI。
- 前一次本地生产构建及 HTTP 检查通过：45 个路由；前端结构检查覆盖 46 页、49 个内部链接、3 个图片资产。
- 最终 ESLint、Next.js/TypeScript 及 OpenNext Workers 构建通过。构建中的 Windows 文件占用已通过停止本次 4180 本地预览及其子进程解决。没有进行真实 Google 登录、真实 DeepSeek 回答、远程 D1 或支付验收。
- 模型测试使用明确的测试夹具，不代表真实模型安全性或效果已经验证。

## 接入阻塞与后续步骤

1. D1：用户已在浏览器确认授权，但本机仍只有旧权限。最新 `whoami` 账号正确、缺少 `d1:write`；实际 `d1 list` 返回 Authentication error 10000。尚未创建远程数据库，不应重复使用过期设备码。
2. Google：已从用户指定的本机文件安全导入 `GOOGLE_CLIENT_ID` 与 `GOOGLE_CLIENT_SECRET` 到正确账号的 `fitrooted-web` Worker，并通过 Secret 名称列表回读确认。文件实为凭据文本，未包含回调元数据；代码要求回调 URL 为 `https://fitrooted.com/api/auth/callback/google`，Google 控制台实际回调仍待联调验证。尚未启用登录或完成真实登录/退出测试。未输出或提交凭据值。
3. DeepSeek：平台已选定，密钥尚未配置。需配置 Secret，建立经核验的可发布知识来源，然后进行真实模型评估。现有文章仍为草稿，未自动进入 AI 知识库。
4. 内容：书籍依据、正式内容审校、完整付费 PDF 和付费交付流程仍未完成。不得把官方科普网页标注成已完成的书籍深度解读。
5. 隐私：实际处理者说明、第三方处理与保留策略仍需定稿；90 天历史过滤及按请求清理不等于独立定时清理已经部署。因此 PRIVACY_READY 继续为 false。
6. 最终验收：Workers 构建、真实数据库迁移、跨账号端到端验证、手机交互、GitHub 同步、部署和公网回归。

## 密钥配置位置

Cloudflare → Workers & Pages → fitrooted-web → Settings → Variables and Secrets。

- `GOOGLE_CLIENT_ID`、`GOOGLE_CLIENT_SECRET`、`DEEPSEEK_API_KEY`：使用 Secret 类型，直接在平台输入，不发到聊天、不写入 Git。
- `SITE_URL`：`https://fitrooted.com`。
- `DEEPSEEK_MODEL`：当前适配器默认 `deepseek-v4-flash`。
- `AUTH_ENABLED`、`PRIVACY_READY`、`AI_ENABLED`：验收前保持 `false`；不要仅因填入密钥就打开。
- D1 的 `DB` 必须在 Bindings 中绑定真实数据库，并同步实际数据库 ID 至部署配置。普通字符串变量不能替代绑定。

支付需在上述功能有实际可用价值后，再单独完成测试模式的订单、权限、下载和退款流程。
