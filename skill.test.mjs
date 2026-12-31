import {test} from "node:test";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
const root=fileURLToPath(new URL("./skills/recontact-ledger/",import.meta.url));
const bytes=p=>readFileSync(new URL(p,import.meta.url));
test("aggregate-only skill uses the same sample and returns the reviewed preview totals",()=>{
 assert.notDeepEqual(bytes("./skills/recontact-ledger/scripts/recontact-preview.mjs"),bytes("recontact-preview.mjs"));
 for(const [file,other] of [["assets/resolved.csv","sample/resolved.csv"],["assets/followup.csv","sample/followup.csv"]]){
   assert.deepEqual(bytes("./skills/recontact-ledger/"+file),bytes(other));
 }
 const r=spawnSync(process.execPath,["scripts/recontact-preview.mjs","--resolved","assets/resolved.csv","--followup","assets/followup.csv","--as-of","2026-10-31T23:59:59Z","--window","14","--hourly","48"],{encoding:"utf8",cwd:root});
 assert.equal(r.status,0);
 assert.deepEqual(JSON.parse(r.stdout),JSON.parse(bytes("sample/summary.json")));
});
