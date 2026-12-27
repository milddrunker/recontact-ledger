# Review a small batch without the website

[返回中文说明](README.zh-CN.md) · [English setup](README.md)

A ticket is a candidate when it follows an AI resolution for the same random customer key and normalized topic. That alone cannot tell us whether the customer wanted the same thing. Keep the people who can see both systems in the decision.

## Try a private review

On an authorized device, run the following command from the extracted folder. The default command omits IDs. The optional `--pairs` flag prints the ticket and resolution references, elapsed hours and human minutes to the terminal. Avoid shared logs, AI services and untrusted consoles.

```sh
node recontact-preview.mjs --resolved sample/resolved.csv --followup sample/followup.csv --as-of 2026-10-31T23:59:59Z --window 14 --hourly 48 --pairs
```

Read `reviewScope` first. A resolution needs a complete observation window and enough matching information. `matchedTickets` includes assignments to open windows. Only `pendingTickets` are ready for manual review. Several later tickets can concern one original request. The share of eligible resolutions that have candidates in a fresh CLI run is `pendingResolutions / complete`. When complete is zero the share is undefined. Never divide the ticket count by the resolution count.

For a boundary example, substitute `sample/window/resolved.csv`, `sample/window/followup.csv`, `2026-10-15T00:00:00Z`, 7 days and $60 per hour. Two tickets match across all ages, but only one belongs to the eligible cohort. The other case has missed a full week of observation by one millisecond. The CLI leaves its 100 minutes outside the cost estimate.

## Check cases in the source systems

The synthetic example has five candidates. A reviewer could decide as follows. None of the scenarios below represents a real conversation.

| Resolution | Later ticket | Minutes | Example decision | What to look for |
| --- | --- | ---: | --- | --- |
| AI-403 | T-203 | 18 | Same issue | Both references concern a single pending refund. |
| AI-405 | T-205 | 12 | Same issue | The same shipment is still missing. |
| AI-408 | T-208 | 16 | Pending | A second return could be for another purchase. |
| AI-412 | T-212 | 9 | Pending | The original refund reference is unavailable. |
| AI-414 | T-214 | 6 | Unrelated | The new delivery concerns another order. |

Do this only inside systems you are permitted to access. Use the references to look up the evidence, keep the decision next to the reference, and leave gaps pending. Record actual labor minutes once per related ticket. Never assume that silence indicates a successful resolution.

## Reconcile by hand

With the sample review, supplied fees are 16 × $0.99 = $15.84. The two confirmed cases add 30 minutes × $48 / 60 = $24.00. The combined estimate is $39.84. Including all 25 pending minutes raises it to $59.84. Six unrelated minutes remain excluded. The review produces two confirmed cases among sixteen eligible resolutions, or 12.5%. Shortening the window to seven days drops T-208, a nine-day follow-up. In a real batch that change may also change the denominator.

[Review decisions](sample/decisions.json) and the [reviewed summary](sample/reviewed.json) supply reproducible reference values. The free CLI identifies candidates only. It does not apply a decision file or authorize any customer action. Report the count of missing fees and durations along with every estimate.

## 中文复核提示

上面的单行命令附加了 `--pairs`，会在本机屏幕列出待复核的两个工单编号、间隔小时和人工分钟数。默认输出没有工单编号。请仅在有权限的设备上查看标识，勿粘贴到外部服务或共享终端。

先看 `reviewScope`。即使客户代号和主题一致，也要回到原系统看是否同一件事。举例来说，AI-403 与 T-203 如果对应同一笔退款，可以确认相关。AI-414 和 T-214 如果送的是不同订单，就要排除。其余证据不足的保持待核状态。一次问题可能有多个后续工单，时间按单加总，复联率按原始解决记录去重。

窗口边界例子请取 `sample/window/` 中两张表，截止时间用 `2026-10-15T00:00:00Z`，7 天，时薪 60 美元。两条匹配中只有一条能进入待核队列。另一条的观察期还差一毫秒，相应的 100 分钟不计入费用。复核涉及成本估算，不产生退款或其他客户操作。
