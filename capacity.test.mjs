import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, writeFileSync, truncateSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const cwd=fileURLToPath(new URL('.',import.meta.url));
const args=['--as-of','2026-10-31T23:59:59Z','--window','14','--hourly','48'];
const data={
  resolved:'resolution_id,customer_key,topic,resolved_at,ai_fee_usd',
  followup:'ticket_id,customer_key,topic,opened_at,human_minutes,channel'
};
function prepare(n,k) {
  return [data[k],...Array.from({length:n},(_,i)=>k==='resolved'
    ? 'R'+i+',private-key-'+i+',return,2026-09-01T00:00:00Z,1'
    : 'T'+i+',private-key-'+i+',return,2026-09-02T00:00:00Z,3,chat')].join('\n');
}
test('capacity guidance stays separate from input failures and normal output',t=>{
  const dir=mkdtempSync(join(tmpdir(),'recontact-capacity-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const a=join(dir,'input-a.csv'),b=join(dir,'input-b.csv');
  function result(ok=false){
    const p=spawnSync(process.execPath,['recontact-preview.mjs','--resolved',a,'--followup',b,...args],{cwd,encoding:'utf8'});
    assert.equal(p.status,ok?0:2);
    assert.equal(ok?p.stderr:p.stdout,'');
    assert.doesNotMatch(p.stderr+p.stdout,/private-key-|input-[ab]\.csv|recontact-capacity-/);
    return JSON.parse(ok?p.stdout:p.stderr);
  }
  writeFileSync(a,prepare(250,'resolved'));
  writeFileSync(b,prepare(250,'followup'));
  const success=result(true);
  assert.equal(success.summary.pendingTickets,250);
  assert.equal(success.pricing,undefined);
  for(const [k,path] of [['resolved',a],['followup',b]]){
    writeFileSync(path,prepare(251,k));
    const err=result();
    assert.equal(err.code,'ROW_LIMIT');
    assert.equal(err.source,k);
    assert.match(err.error,/250/);
    assert.match(err.freeSample,/both files/i);
    assert.match(err.pricing,/^https:\/\/recontact-ledger\.friendlyden8\.chatgpt\.site\/pricing#offline$/);
    assert.match(err.offline,/\$49/);
    writeFileSync(path,prepare(250,k));
  }
  truncateSync(a,2*1024*1024+1);
  assert.equal(result().code,'FILE_LIMIT');
  truncateSync(a,32*1024*1024+1);
  const large=result();
  assert.match(large.error,/32 MiB/);
  assert.equal(large.pricing,undefined);
  for (const bad of ['missing,keys\na,b',Buffer.from([255]),Array(258).fill('x').join(',')]){
    writeFileSync(a,bad);
    const err=result();
    assert.equal(err.pricing,undefined);
    assert.equal(err.offline,undefined);
    assert.equal(err.freeSample,undefined);
  }
  assert.match(readFileSync(join(cwd,'skills/recontact-ledger/SKILL.md'),'utf8'),/same email/);
});
