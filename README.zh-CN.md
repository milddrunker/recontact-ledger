# Recontact Ledger

**核对 AI 客服结案后的重复联系。** 把 AI 结案记录和后续人工工单放在一起，看看哪些客户又找了人工、这些工单用了多少时间。

[English](README.md) · [浏览器交互版](https://recontact-ledger.friendlyden8.chatgpt.site/zh?src=github) · [字段说明](https://recontact-ledger.friendlyden8.chatgpt.site/method) · [Agent 操作说明](AGENT-GUIDE.md)

周一，客服 AI 将退款咨询标记为已解决。周五，顾客又打了电话。电话记录保存在另一套系统里。怎么知道 AI 处理之后还有多少人工工作？

这个免费命令行工具在本机读取两份已去标识的 CSV，找出可能属于同一问题的后续联系，输出汇总 JSON。代码可直接检查，无需安装依赖、登录或设置 API 密钥。

**每份 CSV 不超过 250 条数据时，可先免费核对。** 如果批量更大，或需要保存判断、下次继续复核，[49 美元买断的离线版](https://recontact-ledger.friendlyden8.chatgpt.site/pricing?src=github#offline)每份 CSV 最多支持 10 万条数据。建议先用下方样例验证方法。

**[复跑 24、48、72 小时的同顾客双订单样例](field-test/README.md)**。合成数据里，同一位顾客有两笔订单。按顾客代号看，24 小时内有 15 分钟人工工作。换用两边共用的顾客和订单组合代号，就能排除另一笔订单。检查示例和脚本后运行 `node field-test/verify.mjs ./recontact-preview.mjs`。

![两笔同一问题和一笔无关记录经复核后的合成示例](preview.png)

**[这封邮件算不算 48 小时内的重复联系？](field-test/clock/README.zh-CN.md)** 相同的两份表可能算出不同结果。用八条合成记录，看看验收解决率还缺哪份记录。

**[客服 AI 标记解决后，只看 72 小时会漏掉什么？](examples/zendesk/README.zh-CN.md)** 在这组 Zendesk 合成案例中，观察期延长到七天后，三条解决记录多出两张待核工单。另附原工单回信的核对方法，避免重复统计。

## 作为 Agent 技能使用

[Agent Skill Exchange 操作示例](https://github.com/agentskillexchange/skills/blob/main/skills/review-support-recontacts/SKILL.md)展示了同一顾客有两笔订单时的核对方法。要按订单区分，请在两份工作副本的 `customer_key` 列填入一致的顾客与订单组合代号。单独增加订单列不会改变匹配结果。

[下载独立技能包](https://github.com/milddrunker/recontact-ledger/releases/download/v0.5.0/recontact-ledger-skill.zip)，或检查仓库里的 [skills/recontact-ledger](skills/recontact-ledger)。将解压后的单个 `recontact-ledger` 文件夹放入客户端本地技能目录，保留内部结构。没有安装钩子或常驻服务。在仓库根目录可核对 [Agent 脚本校验值](agent-sha256.txt)。

技能和本机复核命令使用相同的匹配规则。**从 0.5 版开始，Agent 技能对业务数据只提供区间，样本太少会隐藏整份结果。** 技能拒绝 `--pairs` 参数，输出中不带购买链接。运行自带样例时，请以技能文件夹为工作目录。使用业务数据时，由操作人指定私有的本机导出目录作为工作目录，再用绝对路径调用技能脚本。两份 UTF-8 的 `.csv` 普通文件须在该目录或子目录下。请避开链接文件、共享目录和并发改动。工作目录不能是文件系统根目录。这项检查只限制脚本的文件读取，无法限制助手的其他权限。

默认要求有候选复联和无候选复联两组各至少有 5 个只出现在该组的客户键。可用 `--min-keys 10` 提高门槛。同一个人可能对应多个键，键数不能直接当作人数。隐藏结果表示无法披露，不能按零计算，也不要交叉比较重叠样本来推算明细。公开模拟样例使用文档给出的截止时间和时薪时仍可精确复算。小批量业务数据可在获授权的本机使用[独立复核命令](REVIEW.md)。请勿在聊天里分享明细或私有合计。

[试算四条工单的后续成本](https://recontact-ledger.friendlyden8.chatgpt.site/zh?src=github)，看人工复核如何改变结果。

试用时，可让助手调用 `$recontact-ledger`，用自带两份 CSV，截至 2026-10-31T23:59:59Z 看 14 天，时薪 48 美元，只返回汇总。换为业务数据时先检查助手是否获准处理这些记录。命令只在本机运算，助手仍可能将输出发送给云端模型。

## 运行和验收

[直接下载 ZIP](https://codeload.github.com/milddrunker/recontact-ledger/zip/refs/heads/main) · [在本机逐对复核](REVIEW.md) · [POSIX 终端输出预览](cli.png)

以下仓库根目录的命令供本机人工复核，默认输出不带工单编号。仅在有权限的本地环境追加 `--pairs`，可查看完整观察期内需要复核的两个编号、间隔小时和工时，请勿把输出传到共享服务。使用 `node --test` 运行全部测试。

待核工单数请看 `reviewScope.needsReviewTickets` 或 `summary.pendingTickets`。全部匹配数 `matchedTickets` 还含观察期未满的记录。未复核时，有候选复联的原始解决记录占比请看 `possibleRate`，也可以在 `complete` 大于零时用 `pendingResolutions` 除以 `complete`。参见[差一毫秒的窗口例子](sample/window/)。

使用 Node.js 22.13 或更新版本。下载仓库 ZIP 并解压，或克隆仓库，在 PowerShell 或终端中进入项目目录，先阅读脚本，再运行以下命令。

```sh
node --version
node --test check.test.mjs
node recontact-preview.mjs --resolved sample/resolved.csv --followup sample/followup.csv --as-of 2026-10-31T23:59:59Z --window 14 --hourly 48
```

合成数据有 17 条 AI 解决记录，1 条观察期未满，剩下 16 条中有 5 条出现后续联系。命令行将每一对都列为待核对，可和[预期 JSON](sample/summary.json) 比较。

我们向 [They Work, We Play 的教程](https://theyworkweplay.com/guides/start-with-free-ai-tokens/#recontact-ledger-cli)提供了这个 14 天样例。编辑使用[版本 aced1a5](https://github.com/milddrunker/recontact-ledger/tree/aced1a502b0f0019dd5671e23c8a72bdcc423944)复跑，当前预览版的计数也与教程一致。

| 示例金额，美元 | 复核前 | 检查两套系统后 |
| --- | ---: | ---: |
| 观察期完整的 AI 费用 | 15.84 | 15.84 |
| 确认属于同一问题的人工成本 | 0.00 | 24.00 |
| 待核记录若全部相关，额外人工成本 | 48.80 | 20.00 |
| AI 费用加已确认的人工成本 | 15.84 | 39.84 |

[网页示例](https://recontact-ledger.friendlyden8.chatgpt.site/zh?src=github)带有[三条演示判断](sample/decisions.json)。两条相关共计 30 分钟，一条无关耗时 6 分钟，另外两条共 25 分钟待复核。[复核结果](sample/reviewed.json)可以用来对照。所有数字都是演示数据。

## 输入和设置

只处理你有权使用的数据。请先在内部删除姓名、联系方式、工单正文等信息，将两套系统的同一顾客映射成相同的随机代号，统一问题标签。两份文件均使用 UTF-8 编码，首行必须包含列名。

- 第一个表的列为 `resolution_id,customer_key,topic,resolved_at,ai_fee_usd`，每行一个解决事件，费用填可归属的美元金额。
- 第二个表的列为 `ticket_id,customer_key,topic,opened_at,human_minutes,channel`，每行一次后续人工受理，填实际工作分钟数。缺失金额和工时留空，单独标记未知。
- `--as-of` 为两份表都覆盖到的截止时刻。时间使用带 Z 或明确时区偏移的 ISO 8601。晚于截止时间的输入会报错。
- `--window` 选择 1、2、3、7、14 或 30 个完整的 24 小时。 `--hourly` 是美元时薪。金额与分钟须非负，最多两位小数。

唯一编号区分大小写。完全重复的记录会合并，冲突则停止计算。后续工单只归给同一代号、同一标准化主题、窗口内时间最近且严格早于它的解决记录。最近时间并列时暂不归属。汇总分母只含观察期完整、能参与比较的解决记录。

## CSV 超出免费上限时

先挑少量顾客代号，**两份导出都保留这些代号的全部记录**，沿用原数据截止时间。假设同一位顾客的同一个问题先后两次结案，相隔 24 小时，第二次结案 1 小时后又来电。漏掉第二次结案，来电就可能被算成第一次结案后 25 小时。切勿各取前 250 行直接比对。汇报时注明抽样范围，不要把结果外推到全部顾客。

容量超限时，标准错误输出会给出免费抽样办法。如需处理整批文件，请先核对[离线版限制和购买条件](https://recontact-ledger.friendlyden8.chatgpt.site/pricing?src=github#offline)。缺少共同代号、日期无效或导出不完整时，付费无法修复数据。命令不会联网或自动打开浏览器。

## 使用限制

免费命令行每份文件最多 250 条数据、2 MiB 和 256 列，只输出汇总、警告和解释。退出码 0 表示计算完成，2 表示输入有问题。先确认数据覆盖是否充分。没找到后续联系依然可能存在漏数，找到联系也不能直接证明多收费。客服系统可能未导出纯 AI 工单、人工分钟数或可映射的顾客代号。

需要调整列映射或逐对确认时，可用[免费浏览器版](https://recontact-ledger.friendlyden8.chatgpt.site/?src=github)。[离线版](https://recontact-ledger.friendlyden8.chatgpt.site/pricing?src=github#offline)一次性 49 美元，供一个人或一家机构内部使用。每份 CSV 最多 10 万行、32 MiB，可保存复核结果并导出完整报告。结账时请填写 ChatGPT 登录邮箱，使用同一邮箱[领取 ZIP](https://recontact-ledger.friendlyden8.chatgpt.site/delivery)。下载后的应用和命令行工具均可离线使用。详见[许可条款](https://recontact-ledger.friendlyden8.chatgpt.site/terms)和[退款说明](https://recontact-ledger.friendlyden8.chatgpt.site/refund)。

[使用许可](LICENSE.md) · [反馈与隐私](SECURITY.md)。公开报告问题请只提供合成示例，切勿提交真实客服记录。
