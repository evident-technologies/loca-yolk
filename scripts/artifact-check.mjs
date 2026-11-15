import {readdirSync, readFileSync, lstatSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {fileURLToPath} from 'node:url';
export const allowed = ['.nojekyll','CNAME','index.html','robots.txt','scripts/app.js'];
export function inspectArtifact(root) {
  const errors = [];
  const files = [];
  function walk(dir, prefix='') {
    for (const name of readdirSync(dir)) {
      const path = join(dir,name), key = prefix+name, stat = lstatSync(path);
      if (stat.isSymbolicLink()) { errors.push(`Symbolic link: ${key}`); continue; }
      if (stat.isDirectory()) walk(path,key+'/'); else files.push(key);
    }
  }
  walk(root);
  for (const file of files) if (!allowed.includes(file)) errors.push(`Unexpected artifact: ${file}`);
  for (const file of allowed) if (!files.includes(file)) errors.push(`Missing artifact: ${file}`);
  const profile = JSON.parse(readFileSync(new URL('./governance-profiles.json',import.meta.url),'utf8'))['prototype-static'];
  for (const file of files.filter(f=>allowed.includes(f))) {
    const text = readFileSync(join(root,file),'utf8');
    for (const item of profile.forbiddenPatterns) if (new RegExp(item.regex,'i').test(text)) errors.push(`${file}: ${item.name}`);
    if (file.endsWith('.js') && /\bimport\s*(?:\(|.*?from\s*['"])/.test(text)) errors.push(`${file}: unadmitted module dependency`);
    if (file.endsWith('.html') && /\bon\w+\s*=|<script(?![^>]*\bsrc=)/i.test(text)) errors.push(`${file}: inline executable handler/script`);
  }
  return errors;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const errors = inspectArtifact(resolve('dist'));
  if (errors.length) { console.error(errors.join('\n')); process.exitCode=1; }
  else console.log('Artifact boundary passed: exact five-file inventory; emitted JavaScript inspected.');
}
