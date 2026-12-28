// Checks only the bundled synthetic example. No network, writes or external packages.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const here = fileURLToPath(new URL('.', import.meta.url))
const read = name => readFileSync(new URL(name, import.meta.url), 'utf8')
const cutoff = '2026-09-12T00:00:00Z'
const hour = 3_600_000
const elapsed = (start, end) => Date.parse(end) - Date.parse(start)

// These fixed fixtures have plain, unquoted cells. Use a real CSV reader for exports.
function fixture(name) {
  const text = read(name).trimEnd()
  assert.ok(!text.includes('"'))
  const [headers, ...lines] = text.split(/\r?\n/).map(line => line.split(','))
  return lines.map(cells => {
    assert.equal(cells.length, headers.length)
    return Object.fromEntries(headers.map((key, i) => [key, cells[i]]))
  })
}

const anchors = fixture('resolved.csv')
const later = fixture('followup.csv')
const events = fixture('example.csv')
const byResolution = new Map(anchors.map(r => [r.resolution_id, r]))
assert.deepEqual([anchors.length, byResolution.size, later.length, events.length], [3, 3, 4, 6])
assert.ok(anchors.every(r => !r.ai_fee_usd && elapsed(r.resolved_at, cutoff) >= 168 * hour))
assert.ok(events.every(e => e.used_at === byResolution.get(e.usage_key).resolved_at && !e.human_minutes))
assert.ok(later.every(t => events.every(e => e.ticket_key !== t.ticket_id)))

// Check the worksheet separately. The labels are supplied judgments, never CLI predictions.
const [reply, note, related, rule, unrelated, gap] = events
assert.equal(elapsed(reply.last_ai_email_at, reply.updated_at), 73 * hour)
assert.equal(elapsed(reply.used_at, reply.updated_at), 55 * 60_000)
assert.deepEqual([reply.updater_role, note.comment_public, rule.comment_present], ['End-user', 'false', 'false'])
const publicStaff = events.filter(e => e.updater_role === 'Agent' && e.comment_present === 'true' && e.comment_public === 'true')
assert.deepEqual(publicStaff, [related, unrelated])
assert.ok(publicStaff.every(e => elapsed(e.used_at, e.updated_at) === 73 * hour))
assert.deepEqual(events.map(e => e.review_label), [
  'late_customer_reply', 'internal_note', 'human_same_issue',
  'automatic_change', 'human_different_issue', 'history_unavailable',
])
assert.ok(!gap.update_key && !gap.updated_at)

// Independent boundary checks for the four distinct later tickets.
const delays = later.map(t => {
  const candidates = anchors.filter(r => r.customer_key === t.customer_key && r.topic === t.topic)
  assert.equal(candidates.length, 1)
  return elapsed(candidates[0].resolved_at, t.opened_at)
})
assert.deepEqual(delays, [72 * hour, 96 * hour, 168 * hour, 168 * hour + 1])
assert.deepEqual(later.map(t => t.human_minutes), ['9', '6', '', '12'])

console.log('hours,complete,pending_resolutions,pending_tickets,known_pending_minutes,unknown_times,possible_labor_usd')
for (const [days, file, counts] of [
  [3, 'expected-72h.json', [3, 1, 1, 9, 0, 7.2]],
  [7, 'expected-7d.json', [3, 2, 3, 15, 1, 12]],
]) {
  const report = JSON.parse(execFileSync(process.execPath, [
    '../../recontact-preview.mjs', '--resolved', 'resolved.csv', '--followup', 'followup.csv',
    '--as-of', cutoff, '--window', String(days), '--hourly', '48',
  ], { cwd: here, encoding: 'utf8' }))
  assert.deepEqual(report, JSON.parse(read(file)))
  const s = report.summary
  const actual = [s.complete, s.pendingResolutions, s.pendingTickets, s.pendingMinutes, s.unknownMinutes, s.possibleLabor]
  assert.deepEqual(actual, counts)
  assert.equal(s.possibleRate, s.pendingResolutions / s.complete)
  assert.deepEqual([s.confirmedTickets, s.unknownFees, report.reviewScope.costInputsPartial], [0, 3, true])
  assert.equal(report.reviewScope.needsReviewTickets, s.pendingTickets)
  assert.equal(report.warnings.find(w => w.code === 'MISSING_MINUTES').count, 1)
  assert.ok(!('reviewPairs' in report))
  console.log([days * 24, ...actual].join(','))
}
