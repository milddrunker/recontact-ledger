# What human work followed one AI closure?

A bot closed a missing-parcel inquiry at 08:00 UTC on September 1. A separate help desk recorded chat, email, phone and SMS tickets. Both exports are synthetic. Customer C1 has two orders, represented by the stable customer-and-order tokens K1 and K2. The bot handled K1.

## Run locally

With Node.js 22.13+ and a trusted copy of the CLI, place this folder beside `recontact-preview.mjs` and run from that parent directory. You can also pass a different CLI path.

```sh
node field-test/verify.mjs ./recontact-preview.mjs
```

Append `7` to check just seven days on older releases. The full check requires support for 1, 2, 3 and 7 days. No packages or account are needed.

The script runs `--pairs` locally, verifies ticket IDs, elapsed hours, minutes and modeled labor at $48/hour, and prints aggregates. It first uses `customer_key` as supplied. For the second pass it maps `customer_order_key` to `customer_key` in temporary copies of both CSVs, then removes those copies. The CLI matches on the selected key and topic in both runs. Keep real pair data private.

## Expected review queue

Each row covers the same closure through the stated limit, inclusive. All windows are complete at the September 9 cutoff. Do not add the rows together.

| Window | Customer only, tickets / minutes | Customer and order, tickets / minutes | Newly visible ticket |
| --- | ---: | ---: | --- |
| 24h | 1 / 15 | 0 / 0 | T1, chat about K2 |
| 48h | 2 / 24 | 1 / 9 | T2, email exported twice and counted once |
| 72h | 3 / 30 | 2 / 15 | T3, phone call |
| 7 days | 4 / 40 | 3 / 25 | T4, SMS |

T5 opens one millisecond after seven days. Neither run includes it.

## What a reviewer still needs to check

All candidates start pending. Imagine a reviewer checks the two source systems and finds that T2 continues the missing-parcel inquiry, T3 requests a new delivery date, and T4 lacks context. That leaves **9 related minutes** ($7.20 modeled labor) and **10 pending minutes** at seven days. T1 concerns another order. These judgments require evidence outside the CSVs.

Even a related ticket cannot establish that the bot caused the work or that a refund is due. A billing review needs the actual charge and applicable terms. One synthetic closure cannot estimate a production rate.
