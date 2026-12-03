import { mkdirSync, rmSync, copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
rmSync('dist', {recursive:true,force:true});
mkdirSync('dist', {recursive:true});
const result = spawnSync(process.execPath, ['node_modules/typescript/bin/tsc'], {stdio:'inherit'});
if (result.status !== 0) { rmSync('dist', {recursive:true,force:true}); process.exit(1); }
const files = ['index.html','CNAME','.nojekyll','robots.txt'];
for (const file of files) copyFileSync(file, `dist/${file}`);
const digest = path => createHash('sha256').update(readFileSync(path)).digest('hex');
mkdirSync('reports', {recursive:true});
writeFileSync('reports/build-receipt.json', JSON.stringify({schema:'evident.static-build/1', sourceRevision:spawnSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).stdout.trim(), componentVersions:{navigation:'1',typescript:'5.9.3'}, releaseApproved:false, edl:'NOT_BOUND', sourceFiles:Object.fromEntries(['index.html','src/app.ts','tsconfig.json','package.json','package-lock.json','scripts/build.mjs','scripts/artifact-check.mjs','scripts/governance-profiles.json'].map(p=>[p,digest(p)])), outputFiles:Object.fromEntries([...files,'scripts/app.js'].map(p=>[p,{sha256:digest(`dist/${p}`),bytes:readFileSync(`dist/${p}`).length}]))},null,2)+'\n');
