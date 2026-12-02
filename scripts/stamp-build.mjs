// Generate metadata for the exact Git revision being deployed.
// Run as part of Wrangler's build step, not at runtime.
import {execFileSync} from "node:child_process";
import {writeFileSync} from "node:fs";
let commit=process.env.CF_PAGES_COMMIT_SHA||process.env.GITHUB_SHA||"";
if(!/^[0-9a-f]{40}$/i.test(commit)){
 try{commit=execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim()}catch{}
}
if(!/^[0-9a-f]{40}$/i.test(commit))throw new Error("Cannot determine deployed Git commit; refusing to stamp an inaccurate revision");
writeFileSync("public/build-info.json",JSON.stringify({commit},null,2)+"\n");
console.log("Daily Bridge build commit:",commit.slice(0,8));
