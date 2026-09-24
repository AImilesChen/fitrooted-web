# Knowledge 小范围基线检查

日期：2026-09-24。目的：在决定是否改页面或内容前，先验证用户能否用自己的话找到答案，以及找到后是否必须离开 FitRooted 才能理解做法。本次只检查，不修改搜索、文章、会员权益、价格或网站首页。

## 范围与判定方式

- 检查仓库当前的 31 篇已发布默认文章、`publicSearch` / `relatedSearch` 排序和访客权限投影；在本地预览 `http://127.0.0.1:4175` 实际打开搜索、公开文章、预览文章和会员文章。
- 先用 31 个文章原题做控制检查，再挑选 20 个生活化英文问法；每个问法预先指定最应该解决问题的文章。只有出现在“直接相关答案”第一位才算用户顺利找到。出现在“相关阅读”不算找到，因为页面明确告知用户那不是直接答案。
- 抽查 8 篇不同权限和主题的文章。分别判断：访客看到什么、完整正文是否在站内提供方法与例子、来源在页面上承担什么角色。
- 这是人工挑选问题的桌面基线，并非真实用户研究或搜索覆盖率的统计估计。生产数据库可能覆盖仓库默认文章及权限；本轮未能核验生产环境的数据库版本。因此以下数字只适用于当前仓库默认内容与本地预览。

## 一、用户能否找到答案

原题控制：31/31 篇输入文章原题时，目标文章均排在直接结果第一位。生活化问法：**9/20** 个目标文章排在直接结果第一位；另外 **11/20** 个没有进入直接结果，其中 **10 个**出现在“相关阅读”前三位，**1 个**未进入相关阅读前三位。

| 用户可能输入的问题 | 预期文章 slug | 实际位置 |
| --- | --- | --- |
| I can only train twice a week | `two-days-a-week` | 无直接结果；相关阅读第 1 位 |
| Can I work out two days a week | `two-days-a-week` | 无直接结果；相关阅读第 1 位 |
| I can only go to the gym on weekends | `two-days-a-week` | 无直接结果；未进入相关阅读前 3 位 |
| How do I begin strength training | `getting-started` | 无直接结果；相关阅读第 2 位 |
| Do I need weights to exercise at home | `home-equipment` | 直接结果第 1 位 |
| Can I do strength and cardio on the same day | `strength-and-cardio` | 直接结果第 1 位 |
| Will exercise help me lose fat | `realistic-fat-loss` | 直接结果第 1 位 |
| I missed workouts for a month how do I restart | `restart-after-break` | 无直接结果；相关阅读第 1 位 |
| What can I do when my week gets busy | `busy-week` | 无直接结果；相关阅读第 1 位 |
| How do I keep exercising consistently | `staying-consistent` | 无直接结果；相关阅读第 1 位 |
| Is a ten minute workout worth doing | `short-workouts` | 无直接结果；相关阅读第 1 位 |
| How do I start walking for exercise | `walking-start` | 直接结果第 1 位 |
| What should an everyday healthy meal include | `balanced-meals` | 无直接结果；相关阅读第 3 位 |
| How do I read food labels | `food-labels` | 无直接结果；相关阅读第 1 位 |
| How can I make a Chinese style balanced meal | `wellness-meal-building` | 直接结果第 1 位 |
| How do I try tai chi as a beginner | `beginner-tai-chi` | 直接结果第 1 位 |
| What is qigong and how is it different from tai chi | `qigong-basics` | 直接结果第 1 位 |
| How can I move more at my desk | `desk-movement-breaks` | 无直接结果；相关阅读第 1 位 |
| Should I warm up before exercise | `warm-up-cool-down` | 直接结果第 1 位 |
| Do I need an exercise buddy | `exercise-buddy` | 直接结果第 1 位 |

本地页面复核了第一条：`/search?q=I%20can%20only%20train%20twice%20a%20week` 显示“0 answers directly relevant”和“No matching answer yet”，但下方“相关推荐”中第一项正是 `two-days-a-week`；这篇还同时出现在“You can start here”里。用户会先收到“没找到”的错误信号，再看见已有的正确文章。搜索函数使用词面匹配及 0.72 覆盖阈值；这解释了为什么原题可找到、同义生活问法却经常落到相关阅读。它不是文章缺失。

## 二、找到后能否在站内得到答案

默认权限为 **9 篇公开、17 篇预览、5 篇会员**。访客可看公开全文；预览文章可看简短答案，详细步骤和案例被锁定；会员文章访客连简短答案也看不到。注册后的免费试读额外开放 `strength-and-cardio`、`two-days-a-week`、`balanced-meals` 三篇预览全文。这是当前规则的事实记录，不建议在本轮改权益。

| 抽查文章 | 访客实际看到的内容 | 完整文章是否需要跳来源才能用 |
| --- | --- | --- |
| `getting-started`，公开 | 简短答案、第一次学习的步骤和具体一周示例 | 不需要；动作教学可另看专业示范，这是合理的安全边界 |
| `busy-week`，公开 | 备选安排、判断步骤及会议/出行实例 | 不需要 |
| `food-labels`，公开 | 同一计量基础的比较方法、虚构数字算例和购物步骤 | 不需要；来源在答案后供核查 |
| `qigong-basics`，公开 | 基本区别、选择方法及初学实例 | 不需要 |
| `two-days-a-week`，预览 | 三句话回答“两次力量安排”和有氧另计；紧接着是一张来源预览卡及付费提示 | 访客无法看到如何安排两次、实际示例和误区；这些在全文内 |
| `balanced-meals`，预览 | 简短方向；详细餐食组合和购物例子锁定 | 访客只能得到起点，不能看到完整应用 |
| `realistic-fat-loss`，会员 | 只有主题说明、来源预览卡及付费提示，无简短答案 | 访客无法在站内获得直接回答；会员全文有步骤和具体例子 |
| `wellness-meal-prep`，会员 | 只有主题说明及付费预览 | 访客无法获得实际备餐方案；会员全文有示例及食品安全边界 |

本地公开文章 `food-labels` 的阅读路径是：简短答案 → 判断方法 → 完整解释和算例 → 可执行步骤 → 折叠的来源明细。读者不需要打开 NHS 页面才能知道如何比较。预览文章 `two-days-a-week` 则在简短答案之后、付费提示之前展示“ONE SOURCE PREVIEW”；会员文章 `realistic-fat-loss` 更是只有主题说明后接来源卡。**来源的位置对被锁定的访客内容仍偏显眼**，但这与“文章全文写得不够详细”是两个不同问题。

## 三、入口与呈现

- `/knowledge` 首屏已有搜索入口，不存在必须先重做网站首页才能解决的问题。本轮没有发现修改站点 `/` 首页的必要证据。
- 搜索页在结果前有标题、说明、输入框及多个分类入口；正常桌面视口里第一张答案卡要向下滚动才能看到。无直接结果时先展示“未找到”，再展示可能正确的相关推荐，路径不够直接。
- 结果卡以标题、摘要、分钟数及“checked sources”数量为主，不显示一句可独立使用的答案。对只想快速解决问题的用户，来源数量比答案更早进入视线。
- 当前本地未提交的文章页面已把公开全文的逐段来源链接收进正文后的来源区；该状态**不能代表已上线页面**。用户此前生产截图中的逐段“Check support for this point”仍需在正式上线环境另行核验。

## 本轮结论与下一步边界

最先要修的是**自然问法被判为“无答案”**及结果页把正确文章放在“非直接答案”之下。现有公开样本的全文已经能在站内交代方法与例子，不能据此推论 31 篇都要重写。其次应检查预览/会员页在锁定状态下，答案、来源和权益提示的先后顺序。下一轮可以先只动 Knowledge 的搜索判定、搜索结果层级和文章展示模板，拿同一组 20 个问题回归；不需要改会员价格或权益，也不需要重做网站首页。

生产环境内容与权限、不同设备的真实用户任务完成率，以及登录用户的三篇试读体验，均尚未在本次基线中验证；这些应作为后续验收项，不能用本地结果代替。
