import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,cpSync,writeFileSync,rmSync,symlinkSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {inspectArtifact} from '../scripts/artifact-check.mjs';
import {initializeNavigation} from '../dist/scripts/app.js';
function fixture(fn) { const p=mkdtempSync(join(tmpdir(),'loca-boundary-'));try {cpSync('dist',p,{recursive:true});fn(p);}finally{rmSync(p,{recursive:true,force:true});} }
test('built artifact is admitted',()=>assert.deepEqual(inspectArtifact('dist'),[]));
test('reject unknown files and symlinks',()=>fixture(p=>{writeFileSync(join(p,'private.json'),'{}');symlinkSync('/etc/hosts',join(p,'leak'));assert.equal(inspectArtifact(p).length,2);}));
test('reject emitted network, persistence, and dynamic dependencies',()=>{
 for (const source of ['fetch("https://example.invalid")','localStorage.setItem("a","b")','import("./unknown.js")']) fixture(p=>{writeFileSync(join(p,'scripts/app.js'),source);assert.ok(inspectArtifact(p).length);});
});
test('missing output fails closed',()=>fixture(p=>{rmSync(join(p,'scripts/app.js'));assert.ok(inspectArtifact(p).length);}));
test('navigation initializes current position and removes its handler',()=>{
 const calls=[],handlers=new Map(); const view={scrollY:100,addEventListener:(k,f)=>handlers.set(k,f),removeEventListener:(k,f)=>{assert.equal(handlers.get(k),f);handlers.delete(k);}};
 const doc={getElementById:()=>({classList:{toggle:(...args)=>calls.push(args)}})};
 const stop=initializeNavigation(doc,view);assert.deepEqual(calls.pop(),['scrolled',true]);view.scrollY=0;handlers.get('scroll')();assert.deepEqual(calls.pop(),['scrolled',false]);stop();assert.equal(handlers.size,0);
});
test('missing navigation needs no browser capability',()=>initializeNavigation({getElementById:()=>null},{})());
test('HTML has one head and working fragment destinations',()=>{
 const html=readFileSync('dist/index.html','utf8');assert.equal((html.match(/<\/head>/g)||[]).length,1);
 for (const [,id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes(`id="${id}"`),id);
});
