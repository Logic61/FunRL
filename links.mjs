import fs from 'node:fs'
import {dirname,resolve,relative} from 'node:path'
import assert from 'node:assert/strict'
process.chdir(import.meta.dirname)
const paths=fs.readdirSync('docs',{recursive:true}).map(f=>resolve('docs',f))
const available=new Set(paths)
const seen=new Set()
function visit(file){
 if(seen.has(file))return
 seen.add(file)
 if(!file.endsWith('.html'))return
 const html=fs.readFileSync(file,'utf8').replace(/<script(?! [^>]*src=)[^>]*>[\s\S]*?<\/script>/gi,'')
 for(const [,ref] of html.matchAll(/\b(?:href|src)="([^"]+)"/g)){
  if(/^https:\/\/github\.com\/Logic61\/FunRL$|^data:|^#/.test(ref))continue
  assert(!/^(?:\/|\w+:)/.test(ref),ref)
  const target=resolve(dirname(file),ref.endsWith('/')?ref+'index.html':ref.split('#')[0])
  assert(available.has(target),file+' -> '+ref)
  visit(target)
 }
}
visit(resolve('docs/index.html'))
const missing=paths.filter(file=>fs.statSync(file).isFile()&&!seen.has(file)&&!/(?:LICENSE|\.nojekyll|sample\.js|images[\\/])/.test(file))
console.log(seen.size,'reachable paths. Unlinked files:',missing.map(f=>relative('docs',f)))
assert.equal(missing.length,0)
