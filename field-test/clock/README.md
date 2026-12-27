# Does this ticket count as a repeat within 48 hours?

[中文](README.zh-CN.md) · [Free local review](https://recontact-ledger.friendlyden8.chatgpt.site/?src=clock#review) · [Back to setup](../../README.md)

A customer asks about a delivery at **07:50 UTC on September 1**. The bot closes the chat at **08:00**. At **07:55 on September 3**, the customer sends an email about the same delivery. A person spends nine minutes on it.

| When the clock starts | Elapsed time | Inside 48 hours? |
| --- | ---: | --- |
| First message | 48 h 05 min | No |
| Bot closure | 47 h 55 min | Yes |

A dashboard that starts with the first message and a reviewer who starts at closure can disagree even if both have the right records. The [InfiQ SQL example](https://www.infiq.in/glossary/containment-rate) illustrates the first definition. Recontact Ledger starts at closure. The two measures answer different questions. Choose one before comparing suppliers.

## Reproduce the difference

The [eight closures](resolved.csv) and [one email](followup.csv) are synthetic. The first-message time above is extra context. The exports contain the closure time only. The fees are deliberately blank.

After inspecting the preview script, run this from the repository root with Node.js 22.13 or later.

```sh
node recontact-preview.mjs --resolved field-test/clock/resolved.csv --followup field-test/clock/followup.csv --as-of 2026-09-06T00:00:00Z --window 2 --hourly 48
```

Expect eight complete windows, one ticket pending and nine minutes awaiting review. The candidate share is 1/8. The tool has no evidence confirming the reason for the email. The missing fees keep the cost calculation incomplete.

Change the cutoff to `2026-09-03T07:58:00Z`. The email has arrived, but every closure still has two minutes left to observe. Expect one assignment, zero eligible closures and an unavailable rate. Reporting a zero repeat rate would hide the missing observation time.

## Why two exports cannot prove a resolution guarantee

Change the window to `3` and restore the original September 6 cutoff. Now suppose a reviewer independently verifies that the email continues the issue and the other seven requests were resolved. Imagine two possible routing histories.

| What the routing system saw | What the two exports show | Verified successes per eligible first route |
| --- | --- | ---: |
| Nine eligible requests. One additional bot attempt ended without resolution or human ticket. | Eight closures, one later ticket | 7/9 = 77.8% |
| Ten eligible requests. Two such attempts ended without a record in either export. | Eight closures, one later ticket | 7/10 = 70.0% |

A 72% target separates those results. The missing attempts cannot be recovered by changing a join or asking a model to infer them. The buyer and supplier need the original routing counts and agreed exclusions.

For a real example of why definitions matter, see [SSPL's contact centre procurement](https://sahakarsarathi.co.in/tenders/10), especially pages 225, 231 and 401 of the main document and [amendment 3, items 40 and 45](https://sspl-sahakarsarathi-cms-backend.sahakarsarathi.co.in/uploads/corrigendum-3_12112026-1794549675765-373q63cp.pdf#page=5). The amendment uses a 72-hour repeat window. The buyer specifies an independent event record. The example here is illustrative and has no affiliation with either organization.

## Before you rely on the result

Ask the two data owners to agree on the initial route, the inclusion rules, the clock, the shared issue key and the latest complete timestamp in each system. Count a transfer separately from a later request. Review possible repeats in the original systems. A repeat alone cannot establish an overcharge.

If all you need is to find likely follow-ups in two exports, the free version takes up to 250 rows and 2 MiB per file. If you need to verify a contractual rate, obtain the routing events first. A larger file limit cannot supply the missing records.
