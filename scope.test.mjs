import {test} from 'node:test';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const cwd=fileURLToPath(new URL('.',import.meta.url));
function call(extra=[],flag="--followup"){
 return spawnSync(process.execPath,["recontact-preview.mjs","--resolved","sample/window/resolved.csv",flag,"sample/window/followup.csv","--as-of","2026-10-15T00:00:00Z","--window","7","--hourly","60",...extra],{encoding:'utf8',cwd});
}
test("all ages and mature cohort stay separate",()=>{
 const r=call();assert.equal(r.status,0);
 const {summary:s,reviewScope:q,reviewPairs}=JSON.parse(r.stdout);
 assert.equal(reviewPairs,undefined);
 assert.deepEqual([s.complete,s.immature,s.matchedTickets,s.pendingTickets,s.pendingResolutions,s.possibleRate,s.possibleCost],[2,1,2,1,1,0.5,13.03]);
 assert.deepEqual([q.eligibleResolutions,q.allAssignedTickets,q.needsReviewTickets,q.excludedAssignedTickets],[2,2,1,1]);
 assert.doesNotMatch(r.stdout,/SYNTH-/);
});
test("opt-in review output only includes the eligible pair",()=>{
 const r=call(["--pairs"]);assert.equal(r.status,0);
 assert.deepEqual(JSON.parse(r.stdout).reviewPairs,[{resolutionId:"SYNTH-R1",ticketId:"SYNTH-T1",elapsedHours:168,humanMinutes:10}]);
 assert.doesNotMatch(r.stdout,/SYNTH-A|SYNTH-B|SYNTH-T4|SYNTH-R2/);
});
test("mistyped flags are explained separately from file access failures",()=>{
 const r=call([],"--follow-up");assert.equal(r.status,2);assert.equal(r.stdout,"");
 assert.match(JSON.parse(r.stderr).error,/--followup/);assert.doesNotMatch(r.stderr,/UTF-8/);
});
