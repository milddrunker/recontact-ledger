import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, rmdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const [cli, only, ...extra] = process.argv.slice(2)
if (!cli || extra.length || (only !== undefined && only !== '7')) {
  throw Error('Usage: node verify.mjs <path-to-recontact-preview.mjs> [7]')
}

const here = fileURLToPath(new URL('.', import.meta.url))
const names = ['resolved.csv', 'followup.csv']
const cutoff = '2026-09-09T08:00:00Z'
// Hand-counted cumulative queues. Each entry gives the ticket IDs and total minutes.
const cases = [
  [1, ['T1', 15], ['', 0]],
  [2, ['T1 T2', 24], ['T2', 9]],
  [3, ['T1 T2 T3', 30], ['T2 T3', 15]],
  [7, ['T1 T2 T3 T4', 40], ['T2 T3 T4', 25]],
]
const tickets = { T1: [24, 15], T2: [48, 9], T3: [72, 6], T4: [168, 10] }

function check(folder, days, [ids, minutes]) {
  const [resolved, followup] = names.map(name => join(folder, name))
  const result = JSON.parse(execFileSync(process.execPath, [
    resolve(cli), '--resolved', resolved, '--followup', followup, '--pairs',
    '--as-of', cutoff, '--window', String(days), '--hourly', '48',
  ], { encoding: 'utf8' }))
  const { summary: s, reviewScope: scope, reviewPairs } = result
  const expected = ids ? ids.split(' ').map(id => ['R1', id, ...tickets[id]]) : []
  assert.equal(result.windowDays, days)
  assert.deepEqual([s.complete, s.followups, s.duplicateFollowups], [1, 5, 1])
  assert.deepEqual(reviewPairs.map(p => [p.resolutionId, p.ticketId, p.elapsedHours, p.humanMinutes])
    .sort((a, b) => a[2] - b[2]), expected)
  assert.equal(scope.needsReviewTickets, expected.length)
  assert.equal(s.pendingTickets, expected.length)
  assert.equal(s.pendingMinutes, minutes)
  assert.equal(s.pendingResolutions, Number(minutes > 0))
  assert.deepEqual([s.confirmedTickets, s.confirmedMinutes, s.confirmedLabor], [0, 0, 0])
  assert.equal(s.possibleLabor, minutes * 48 / 60)
  return [s.pendingTickets, s.pendingMinutes]
}

const tmp = mkdtempSync(join(here, '.orders-'))
try {
  // Only the headers of these two fixed fixtures change. Both exports must use the same key.
  for (const name of names) {
    const csv = readFileSync(join(here, name), 'utf8')
    writeFileSync(join(tmp, name), csv.replace(',customer_key,', ',customer_only_key,')
      .replace(',customer_order_key', ',customer_key'), { flag: 'wx' })
  }
  console.log('hours,customer_tickets,customer_minutes,order_tickets,order_minutes')
  for (const [days, customer, order] of cases) {
    if (only && days !== 7) continue
    console.log([days * 24, ...check(here, days, customer), ...check(tmp, days, order)].join(','))
  }
} finally {
  for (const name of names) rmSync(join(tmp, name), { force: true })
  rmdirSync(tmp)
}
