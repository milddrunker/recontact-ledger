import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync,writeFileSync,readFileSync,truncateSync,mkdirSync,linkSync,symlinkSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,resolve,dirname,basename,parse} from "node:path";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";

const root=fileURLToPath(new URL("./",import.meta.url));
const folder=join(root,"skills","recontact-ledger");
const skill=join(folder,"scripts","recontact-preview.mjs");
const consoleCLI=join(root,"recontact-preview.mjs");
const cases=readFileSync(join(folder,"assets","resolved.csv"),"utf8");
const responses=readFileSync(join(folder,"assets","followup.csv"),"utf8");
const refuse=/KEYFORCHECK|CASEFORCHECK|TICKETFORCHECK|file-by-name|T-203|AI-403|K03|reviewPairs|\bhttps?:|pricing|\$49|ChatGPT|offline edition|\.stack\b|node:fs|file:\/\//i;
function run(cwd,{a="resolved.csv",b="followup.csv",opts=[],window=7,ok=false,entry=skill}={}){
 const result=spawnSync(process.execPath,[entry,"--resolved",a,"--followup",b,"--as-of","2026-10-31T23:59:59Z","--window",String(window),"--hourly","48",...opts],{cwd,encoding:"utf8",timeout:12000});
 assert.equal(result.status,ok?0:2);
 assert.equal(ok?result.stderr:result.stdout,"");
 if(entry===skill)assert.doesNotMatch(result.stdout+result.stderr,refuse);
 return JSON.parse(ok?result.stdout:result.stderr);
}
function fixture(t){
 const temp=mkdtempSync(join(tmpdir(),"recontact-scope-"));
 const dir=join(temp,"private");
 mkdirSync(dir);
 writeFileSync(join(temp,"outside.csv"),cases);
 writeFileSync(join(dir,"resolved.csv"),cases);
 writeFileSync(join(dir,"followup.csv"),responses);
 t.after(()=>{
  assert.equal(dirname(resolve(temp)),resolve(tmpdir()));
  assert.ok(/^recontact-scope-[0-9a-zA-Z]+$/.test(basename(temp)));
  rmSync(temp,{recursive:true,force:true});
 });
 return dir;
}
test("agent script has its own published digest",()=>{
 const sha=createHash("sha256").update(readFileSync(skill)).digest("hex");
 assert.equal(readFileSync(join(root,"agent-sha256.txt"),"utf8").trim(),sha+"  skills/recontact-ledger/scripts/recontact-preview.mjs");
});
test("two entry points agree across all observation windows",t=>{
 const dir=fixture(t);
 for(const window of [1,2,3,7,14,30]){
   const o={ok:true,window};
   assert.deepEqual(run(dir,{...o,a:join(dir,"resolved.csv")}),run(dir,{...o,entry:consoleCLI}));
 }
 const manual=run(dir,{ok:true,entry:consoleCLI,opts:["--pairs"]});
 assert.equal(manual.reviewPairs.length,4);
 const denied=run(dir,{opts:["--pairs"]});
 assert.match(denied.error,/aggregate/);
 assert.ok(run(dir,{opts:["--hourly","140"]}).error);
});
test("the skill accepts only regular CSV files in the chosen working directory",t=>{
 const dir=fixture(t);
 const outside=resolve(dir,"..","outside.csv");
 writeFileSync(join(dir,"file-by-name.log"),cases);
 mkdirSync(join(dir,"sub.csv"));
 for(const a of ["../outside.csv",outside,"file-by-name.log","file-by-name.csv","sub.csv"]){
   const issue=run(dir,{a});
   assert.match(issue.error,/working directory/);
 }
 const both={a:join(dir,"resolved.csv"),b:join(dir,"followup.csv")};
 assert.match(run(parse(dir).root,both).error,/working directory/);
 assert.match(run(dir,{b:outside}).error,/working directory/);
});
test("linked files stay outside the approved review",t=>{
 const dir=fixture(t),outside=resolve(dir,"..","outside.csv");
 linkSync(outside,join(dir,"linked.csv"));
 assert.match(run(dir,{a:"linked.csv"}).error,/working directory/);
 const other=resolve(dir,"..","other");mkdirSync(other);writeFileSync(join(other,"example.csv"),cases);
 symlinkSync(other,join(dir,"mapped"),process.platform==="win32"?"junction":"dir");
 assert.match(run(dir,{a:"mapped/example.csv"}).error,/working directory/);
 if(process.platform!=="win32"){
   symlinkSync(outside,join(dir,"sym.csv"));
   assert.match(run(dir,{a:"sym.csv"}).error,/working directory/);
 }
});
test("file and row limits, missing fields and decoding failures never disclose identifiers",t=>{
 const dir=fixture(t),a=join(dir,"resolved.csv"),b=join(dir,"followup.csv");
 const h=cases.split(/\r?\n/)[0];
 function make(n){return [h,...Array.from({length:n},(_,i)=>"CASEFORCHECK"+i+",KEYFORCHECK,Refund,2026-10-01T00:00:00Z,0.99")].join("\n")}
 writeFileSync(a,make(250));assert.equal(run(dir,{ok:true}).status,"withheld");assert.equal(run(dir,{ok:true,entry:consoleCLI}).summary.complete,250);
 writeFileSync(a,make(251));
 const e=run(dir);assert.equal(e.code,"ROW_LIMIT");assert.match(e.freeSample,/both files/);
 const start=h+","+Array.from({length:40},(_,i)=>"extra"+i).join(",")+"\nCASEFORCHECK,KEYFORCHECK,Refund,2026-10-01T00:00:00Z,1,"+("x".repeat(53000)+",").repeat(39);
 const exact=start+"x".repeat(2097152-start.length-1)+"\n";
 writeFileSync(a,exact);assert.equal(run(dir,{ok:true}).status,"withheld");assert.equal(run(dir,{ok:true,entry:consoleCLI}).summary.complete,1);
 truncateSync(a,2097153);assert.equal(run(dir).code,"FILE_LIMIT");
 writeFileSync(a,cases);
 truncateSync(b,2097153);assert.equal(run(dir).code,"FILE_LIMIT");
 for(const broken of [Buffer.from([255]),"KEYFORCHECK,TICKETFORCHECK\nCASEFORCHECK,9","not,valid\nsample,data"]) {
   writeFileSync(b,broken);
   assert.ok(run(dir).error);
 }
});
