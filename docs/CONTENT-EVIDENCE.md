# 首批内容与免费工作簿证据记录

核验日期：2026-09-07。范围：5 篇英文原创短文 + 8 页免费编辑样章。所有文章保持 `status: draft`；`sourceChecked` 表示自动访问官方网页并核对相关事实，不代表人工专业审校、医学背书或收费成品验收。

## 逐点来源

| 内容 slug | 事实点与出处位置 | 原创部分与限制 |
|---|---|---|
| getting-started | CDC, What Counts as Physical Activity for Adults：Aerobic activity / Muscle strengthening；成人活动包括两类活动 | 预约、备用选项与记录提示为原创；没有个体强度处方 |
| restart-after-break | NIDDK, Tips for Starting Physical Activity 开头：逐步开始；HHS Questions & Answers：少量开始可能更可行 | 仅工作、旅行等普通日程中断；排除病伤及孕产恢复 |
| understanding-progress | HHS Questions & Answers：逐步建立活动 | 记录日期、活动、可选时长是产品设计，未声称经验证可以减脂；不记录体重/身体测量/症状 |
| everyday-meals | NHS Eatwell Guide：Introduction、Combination foods；跨一天或一周看食物组平衡 | 菜单采购示例为原创；无热量、宏量营养素或个体份量 |
| wellness-context | NCCIH Tai Chi：What is tai chi?；传统起源、缓慢动作、呼吸与注意 | 只采用文化描述，不引用治疗研究结果，不卖药或补充剂 |

完整作者、标题、URL、网页章节在 `lib/starter-content.mjs` 的 `references` 中。每篇文章用 `sourceIds` 关联；含来源事实的正文段另有 section-level `sourceIds`，其余为明确标识的原创规划建议。PDF 最后一页也有可点击来源。

## 书籍来源边界

本轮没有取得并核实任何商业书籍完整版本、页码或授权，因此不声称文章是书籍深读、不编造书籍页码。HHS 第二版指南 PDF 搜索可发现，但网页读取返回文件过大；本轮改用同一机构可读取的 Questions & Answers，不虚构已读整本指南。后续如加入书籍，必须记录版次、实际读到的章节/页码及授权状态；事实仍需检查是否过时。

## 来源质量注意

- NIDDK 页面中还含旧的连续 10 分钟描述；本轮**不采用**该句，仅采用开头开始少量活动的原则，避免与更新指南混用。
- NHS 页尾显示上次审查 2022-11-29、计划复审 2025-11-29；访问日期不能冒充网页已更新。只用于基础食物组知识，独立编辑复核仍待完成。
- NCCIH 页面大量疾病研究段落不进入产品内容，只使用文化定义部分。
- 资料不构成已核验的个性化训练计划，原文重述有限；大部分是原创日程规划提示。

## PDF 交付与复现

- 生成器：`scripts/build-starter-workbook.py`，ReportLab。
- 文件：`public/downloads/fitrooted-starter-sample.pdf`。
- 8 页：封面/范围、第一周准备、四张周计划及记录表、四周复盘、出处。
- 四周指四张组织和记录表，不是收费四周训练课程，不承诺减脂效果。
- 静态可打印，不是交互式 PDF 表单；无需登录或上传记录；免费样章与付费资料必须在 UI 中区分。
- 收费开关不得因为该 PDF 文件存在就开放。上线发布门禁由主流程决定，不自动更改内容状态。

## 验证结果

已用 pypdf 验证 8 页、每页可提取文字、末页 4 个来源链接。Poppler 已渲染全部 8 页并视觉检查；修复末页长 URL 越过页边距后再次检查。Node 导入验证 5 篇文章均为 draft、每个 sourceId 都能解析。Poppler 有系统字体映射提示，但实际使用的 Helvetica 页面渲染正常。本文件不声称已部署。
