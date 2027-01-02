import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {fileURLToPath} from "node:url";
import {join} from "node:path";
import {spawnSync} from "node:child_process";
const cli=fileURLToPath(new URL("./skills/recontact-ledger/scripts/recontact-preview.mjs",import.meta.url));
const sample=name=>readFileSync(new URL("sample/"+name+".csv",import.meta.url),"utf8");
function example({matches=5,unmatched=5,collapse=false,many=false,both=false,minutes,fees}={}){
 const r=["resolution_id,customer_key,topic,resolved_at,ai_fee_usd"];
 const t=["ticket_id,customer_key,topic,opened_at,human_minutes,channel"];
 for(let i=0;i<matches+unmatched;i++){
  const customer=collapse&&i<matches?0:both&&i===matches?0:i;
  r.push("R"+i+",PRIVATE"+customer+",Topic"+i+",2026-09-01T05:00:00Z,"+(fees??"3.70"));
  if(i<matches){
   t.push("I"+i+",PRIVATE"+customer+",Topic"+i+",2026-09-01T07:00:00Z,"+(minutes?.[i]??11)+",phone");
   if(many)for(let j=0;j<6;j++)t.push("J"+i+"-"+j+",PRIVATE"+customer+",Topic"+i+",2026-09-01T07:00:00Z,2,phone");
  }
 }
 return [r.join("\n"),t.join("\n")];
}
function run(t,pair,extra=[],status=0,rate="48"){
 const folder=mkdtempSync(join(tmpdir(),"ledger-safe-"));
 t.after(()=>rmSync(folder,{recursive:true,force:true}));
 writeFileSync(join(folder,"resolved.csv"),pair[0]);writeFileSync(join(folder,"followup.csv"),pair[1]);
 const r=spawnSync(process.execPath,[cli,"--resolved","resolved.csv","--followup","followup.csv","--as-of","2026-10-31T23:59:59Z","--window","14","--hourly",rate,...extra],{cwd:folder,encoding:"utf8",timeout:10000});
 assert.equal(r.status,status,r.stderr);
 assert.equal(status?r.stdout:r.stderr,"");
 const out=status?r.stderr:r.stdout;
 assert.doesNotMatch(out,/PRIVATE|Topic[0-9]|customerKey|ticketId|resolutionId|ticketIds|aiFees|confirmedLabor|knownCost|possibleRate|pendingResolutions|summary|warnings|reviewScope|matchedTickets|reviewPairs/);
 return JSON.parse(out);
}
test("withhold both sides and costs if either group is small",t=>{
 const ref=run(t,example({matches:1,unmatched:1}));
 assert.equal(ref.status,"withheld");
 assert.deepEqual(Object.keys(ref).sort(),["format","guidance","minKeys","status"]);
 for(const data of [{matches:0,unmatched:20},{matches:4,unmatched:90},{matches:90,unmatched:4},{matches:10,unmatched:0},{matches:4,many:true},{collapse:true},{both:true}]){
  assert.deepEqual(run(t,example(data)),ref);
 }
});
test("sufficient disjoint groups yield bounded ranges, no precise fees or labor",t=>{
 const data=run(t,example());
 assert.equal(data.status,"grouped");
 assert.deepEqual(data.bands,{
  eligibleResolutions:{minInclusive:10,maxExclusive:20},candidateRatePercent:{minInclusive:50,maxExclusive:55},
  ticketsForReview:{minInclusive:5,maxExclusive:10},pendingMinutes:{minInclusive:30,maxExclusive:60},
  potentialLaborUSD:{minInclusive:24,maxExclusive:48}
 });
 assert.deepEqual(run(t,example({fees:"88.52"})),data);
 assert.equal(run(t,example(),[],0,"0").bands.potentialLaborUSD,null);
});
test("missing, concentrated or few nonzero time contributors suppress both dependent ranges",t=>{
 for(const minutes of [[""],[83],[0,0,0,0,0],[0]]){
  const data=run(t,example({minutes}));
  assert.equal(data.status,"grouped");
  assert.equal(data.bands.pendingMinutes,null);assert.equal(data.bands.potentialLaborUSD,null);
 }
});
test("a higher group minimum works and cannot be lowered or repeated",t=>{
 assert.equal(run(t,example(),["--min-keys","6"]).status,"withheld");
 assert.equal(run(t,example({matches:6,unmatched:6}),["--min-keys","6"]).status,"grouped");
 for(const v of ["0","4","5.5","6e1","101","05"])assert.ok(run(t,example(),["--min-keys",v],2).error);
 assert.ok(run(t,example(),["--min-keys","10","--min-keys","5"],2).error);
});
test("changing one example field or rate disables the published example output",t=>{
 const a=sample("resolved"),b=sample("followup");
 assert.ok(run(t,[a.replace("0.99","3.97"),b]).status);
 assert.ok(run(t,[a,b.replace("18,Phone","24,Phone")]).status);
 assert.ok(run(t,[a,b],[],0,"50").status);
 assert.equal(run(t,[a,b],["--min-keys","6"]).status,"withheld");
});
