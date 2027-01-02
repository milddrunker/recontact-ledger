import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const root=new URL('./skills/recontact-ledger/',import.meta.url);
const md=readFileSync(new URL('SKILL.md',root),'utf8');
test('discovery metadata names the task, version, consent and local limits',()=>{
  const description=md.match(/^description: (.+)$/m)?.[1];
  assert.ok(description&&description.length<=1024);
  for (const phrase of ['support tickets','repeat contacts','AI support','customer support','follow-up cost'])assert.ok(description.includes(phrase));
  assert.match(md,/version: "0\.4\.1"/);
  assert.match(md,/250 data rows, 2 MiB and 256 columns/);
  assert.match(md,/Never send files, visit checkout or buy on the operator's behalf/);
});
for(const [window,pending,minutes,cost] of [[7,4,45,36],[14,5,61,48.8]]){
 test('documented '+window+' day example reports pending costs without claiming confirmed work',()=>{
  const r=spawnSync(process.execPath,['scripts/recontact-preview.mjs','--resolved','assets/resolved.csv','--followup','assets/followup.csv','--as-of','2026-10-31T23:59:59Z','--window',String(window),'--hourly','48'],{cwd:root,encoding:'utf8'});
  assert.equal(r.status,0);assert.equal(r.stderr,'');
  const {summary:s}=JSON.parse(r.stdout);
  assert.deepEqual([s.complete,s.pendingTickets,s.pendingResolutions,s.pendingMinutes,s.possibleLabor,s.confirmedTickets,s.immature],[16,pending,pending,minutes,cost,0,1]);
  assert.equal(s.possibleRate,pending/16);
  assert.doesNotMatch(r.stdout,/reviewPairs|AI-403|T-203|https?:\/\//);
 });
}
