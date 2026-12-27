import {test} from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {fileURLToPath} from "node:url";
const cwd=fileURLToPath(new URL(".",import.meta.url));
const bytes=p=>readFileSync(new URL(p,import.meta.url));
const run=(days="14",cutoff="2026-10-31T23:59:59Z")=>spawnSync(process.execPath,["recontact-preview.mjs","--resolved","sample/resolved.csv","--followup","sample/followup.csv","--window",days,"--hourly","48","--as-of",cutoff],{cwd,encoding:"utf8"});
test("preview source integrity",()=>assert.equal(createHash("sha256").update(bytes("recontact-preview.mjs")).digest("hex"),bytes("preview-sha256.txt").toString().split(" ")[0]));
test("example matches the reference and emits no customer IDs",()=>{
 const result=run();assert.equal(result.status,0);assert.deepEqual(JSON.parse(result.stdout),JSON.parse(bytes("sample/summary.json")));
 assert.doesNotMatch(result.stdout,/K03|T-203|AI-403/);
});
test("narrower window has four candidates",()=>assert.equal(JSON.parse(run("7").stdout).summary.pendingTickets,4));
test("bad cutoff and unsupported windows fail closed",()=>{for(const x of [run("12"),run("14","2026-09-30T00:00:00Z")]){assert.equal(x.status,2);assert.equal(x.stdout,"");assert.ok(JSON.parse(x.stderr).error)}});
