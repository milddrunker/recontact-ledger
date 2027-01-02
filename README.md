# Recontact Ledger

**Measure repeat contacts after AI support.** Compare a list of AI resolutions with later support tickets, then review the staff time behind each possible match.

[中文版](README.zh-CN.md) · [Interactive review](https://recontact-ledger.friendlyden8.chatgpt.site/?src=github#review) · [Field guide](https://recontact-ledger.friendlyden8.chatgpt.site/method) · [Agent instructions](AGENT-GUIDE.md)

A support bot closes a refund request on Monday. The customer calls on Friday. The call lives in a different system. How much human work happened after the AI marked the request resolved?

Use this free, dependency-free Node.js command to find candidate repeat contacts across two de-identified CSV files. It runs locally, reads only the two paths you provide and prints aggregate JSON. Review the source before running it. No account, API key or package installation is needed.

**Start free with up to 250 rows per CSV.** If you review larger batches or need to save decisions between sessions, the [US $49 one-time offline edition](https://recontact-ledger.friendlyden8.chatgpt.site/pricing?src=github#offline) handles up to 100,000 rows per CSV. Try the sample below before buying.

**[Try a 24/48/72-hour follow-up check](field-test/README.md)** · One customer has two orders. At 24 hours, matching by customer flags 15 minutes of work. Matching by the shared order key rules it out. Use `node field-test/verify.mjs ./recontact-preview.mjs` after inspecting both files. All examples are synthetic.

![Sample after two confirmed matches and one unrelated ticket](preview.png)

**[Does this ticket count within 48 hours?](field-test/clock/README.md)** See why two teams with identical exports can disagree, and which extra record you need before checking a resolution target.

**[What does a 72-hour check miss after an AI resolution?](examples/zendesk/README.md)** Try the Zendesk example with three synthetic resolutions. The next four days add two tickets to review. The worksheet shows why replies on the original ticket belong in a separate check.

## Use it as an agent skill

For a customer with two orders, follow the [Agent Skill Exchange walkthrough](https://github.com/agentskillexchange/skills/blob/main/skills/review-support-recontacts/SKILL.md). To compare by order, put the same pseudonymous customer-and-order key in `customer_key` in both working copies. Adding a separate order column leaves the match unchanged.

[Download the standalone skill](https://github.com/milddrunker/recontact-ledger/releases/download/v0.5.0/recontact-ledger-skill.zip) or inspect [skills/recontact-ledger](skills/recontact-ledger). Extract the single `recontact-ledger` folder into the client's local skills directory, keeping its subfolders. No install hook or service runs. [Verify the agent script](agent-sha256.txt) from the repository root.

The Skill and the local review CLI use the same matching rules. **Version 0.5 changes the Agent Skill output for private inputs.** It returns ranges or withholds the report. It rejects `--pairs` and keeps sales links out of its output. Run the bundled example from the Skill folder. For real data, have the operator select a private export directory as the working directory and pass the absolute path to the Skill script. Use ordinary UTF-8 `.csv` files inside that directory. Avoid linked files, shared folders and concurrent changes. The working directory cannot be a filesystem root. This file check does not sandbox the agent.

Each side of the comparison needs five distinct customer keys exclusive to that side by default. Use `--min-keys 10` for a stricter rule. Keys are proxies, so different keys can still describe one person. Withheld results are unknown. Do not combine overlapping runs to infer small values. The public sample remains exact at the documented cutoff and rate. The [standalone reviewer command](REVIEW.md) still works for small files on an approved local machine. Never share individual records or private totals in chat.

[Try the four-ticket example](https://recontact-ledger.friendlyden8.chatgpt.site/seven-day-recontact?src=github) to see how a human decision changes the cost.

For the synthetic example, ask your assistant to use `$recontact-ledger` with its included CSV files, a 14-day window ending 2026-10-31T23:59:59Z, and a labor rate of $48/hour. Request aggregate output only. For real files, first check that your assistant is approved to access them. Running a local command does not prevent your assistant from relaying results to a hosted model.

## Run a reproducible check

[Download the ZIP](https://codeload.github.com/milddrunker/recontact-ledger/zip/refs/heads/main) · [Walk through a review locally](REVIEW.md) · [Preview terminal output in a POSIX shell](cli.png)

The separate top-level CLI is for local reviewers. Its default output contains no case IDs. Add `--pairs` **only in an approved local environment** to include an eligible review queue with resolution and ticket references. Keep this output private. Run `node --test` for all checks.

Use `reviewScope.needsReviewTickets` or `summary.pendingTickets` for the number of tickets to review. `matchedTickets` includes assignments to open observation windows. For the share of eligible resolutions with a candidate in this unreviewed CLI run, read `possibleRate` or divide `pendingResolutions` by `complete` when the denominator is positive. The [one-millisecond boundary fixture](sample/window/) shows why those counts differ.

With Node.js 22.13 or later, download the repository ZIP or clone it, then change into the extracted folder. All commands work in PowerShell and POSIX shells.

```sh
node --version
node --test check.test.mjs
node recontact-preview.mjs --resolved sample/resolved.csv --followup sample/followup.csv --as-of 2026-10-31T23:59:59Z --window 14 --hourly 48
```

The synthetic sample has 17 resolutions. One window remains open. Of the 16 eligible resolutions, 5 have later contacts. The CLI starts all pairs as pending. See [expected JSON](sample/summary.json).

[They Work, We Play reproduced this 14-day example](https://theyworkweplay.com/guides/start-with-free-ai-tokens/#recontact-ledger-cli) using [commit aced1a5](https://github.com/milddrunker/recontact-ledger/tree/aced1a502b0f0019dd5671e23c8a72bdcc423944). We contributed the example to their guide. The current preview produces the same counts.

| USD in the example | Before review | After checking the two systems |
| --- | ---: | ---: |
| AI fees on eligible cases | 15.84 | 15.84 |
| Labor on confirmed matches | 0.00 | 24.00 |
| Additional labor if remaining candidates match | 48.80 | 20.00 |
| Fees plus confirmed work | 15.84 | 39.84 |

The [browser example](https://recontact-ledger.friendlyden8.chatgpt.site/?src=github#review) applies [three illustrative judgments](sample/decisions.json). Two cases with 30 minutes of work are related, one six-minute contact is unrelated, and two cases with 25 minutes remain to review. [Reviewed JSON](sample/reviewed.json) shows the difference. These are synthetic numbers.

## Prepare exports

Use only data you have permission to process. Remove names, contact details, free text and other identifiers before running. Keep one shared random customer key across both systems. Use the same short issue labels. Each CSV needs a UTF-8 header.

- `resolution_id,customer_key,topic,resolved_at,ai_fee_usd` identifies an AI resolution and any known attributable USD fee.
- `ticket_id,customer_key,topic,opened_at,human_minutes,channel` describes a later ticket with human involvement. Use actual labor minutes. Blank amounts remain unknown.
- `--as-of` is the common data cutoff. All times need ISO 8601 with Z or an explicit offset. Rows after the cutoff are rejected.
- `--window` takes 1, 2, 3, 7, 14 or 30 complete 24-hour days. `--hourly` is a USD labor rate. Amounts are nonnegative decimals with at most two fractional digits.

Use unique, case-sensitive IDs. Identical duplicates collapse, conflicts stop the run. Match each later ticket to the closest strictly earlier resolution with the same key and normalized topic in the window. Equal-time ties stay out. Only eligible resolutions with a complete observation window contribute to rates and costs.

## If a CSV exceeds the preview limit

Keep **all rows for the same small set of customer keys in both exports**, with the original data cutoff. Suppose the same person had two closures 24 hours apart and a call one hour later. Dropping the second closure can make that call appear to follow the first one by 25 hours. Never take the first 250 rows of each file independently. Report the sampled scope and avoid extrapolating to all customers.

A capacity error on stderr includes a free sampling option. For larger batches, check the [offline limits and purchase terms](https://recontact-ledger.friendlyden8.chatgpt.site/pricing?src=github#offline). A purchase cannot repair missing keys, invalid dates or incomplete exports. The CLI never sends data or opens a browser.

## Limits and scope

Each file is limited to 250 data rows, 2 MiB and 256 columns. The preview returns the aggregate, warnings and method notes. Exit code 0 indicates a completed calculation, 2 indicates an error. Review warnings before interpreting results. No visible recontact cannot establish success. A recontact cannot establish an incorrect bill. Help desk exports can omit AI-only tickets, human labor time or consistent identity fields.

Use the free [browser review](https://recontact-ledger.friendlyden8.chatgpt.site/?src=github) to map columns, inspect IDs and confirm cases manually. The [offline edition](https://recontact-ledger.friendlyden8.chatgpt.site/pricing?src=github#offline) is US $49 once for one person or organization. It supports up to 100,000 rows and 32 MiB per CSV, saved decisions and full report exports. Use the same email at checkout and at ChatGPT sign-in to [retrieve the ZIP](https://recontact-ledger.friendlyden8.chatgpt.site/delivery). The downloaded app and CLI work offline. See [license terms](https://recontact-ledger.friendlyden8.chatgpt.site/terms) and [refunds](https://recontact-ledger.friendlyden8.chatgpt.site/refund).

[Use terms](LICENSE.md) · [Security and feedback](SECURITY.md). Please use synthetic examples when reporting bugs. No real ticket data in issues.
