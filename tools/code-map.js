// Developer tool. Rewrites the line numbers in AGENTS.md. Run: node tools/code-map.js
// Each app.js row starts at its first name and ends where the next row starts.
const fs=require('fs'),path=require('path')
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8')
const count=f=>read(f).trimEnd().split('\n').length
const code=read('app.js'),lines=code.trimEnd().split('\n'),problems=[]
const starts=new Map()
lines.forEach((line,i)=>{
 const m=line.match(/^(?:async )?(?:function|const|let|var|class) ([\w$]+)/)
 if(m&&!starts.has(m[1]))starts.set(m[1],i+1)
})
function section(text,name,fn){
 const re=new RegExp('(<!-- '+name+':start[^\\n]*\\n)([\\s\\S]*?)(<!-- '+name+':end)')
 if(!re.test(text))throw Error('AGENTS.md has no '+name+' section')
 return text.replace(re,(_,a,body,b)=>a+fn(body)+b)
}
let doc=read('AGENTS.md')
doc=section(doc,'map',body=>{
 const all=body.trimEnd().split('\n'),head=all.slice(0,2)
 const rows=all.slice(2).map(row=>{
  const cells=row.split('|').map(s=>s.trim()),names=[...cells[3].matchAll(/`([^`]+)`/g)].map(m=>m[1])
  for(const n of names)if(!new RegExp('(^|[^\\w$])'+n.replace(/\$/g,'\\$')+'($|[^\\w$])').test(code))problems.push('not in app.js: '+n)
  if(!starts.has(names[0]))problems.push('row must start with a top-level name: '+names[0])
  return {cells,at:starts.get(names[0])||0}
 }).sort((a,b)=>a.at-b.at)
 return [...head,...rows.map((r,i)=>'| '+(r.at+'–'+((rows[i+1]?.at||lines.length+1)-1))+' | '+r.cells[2]+' | '+r.cells[3]+' |')].join('\n')+'\n'
})
const listed=new Set(['app.js'])
doc=section(doc,'files',body=>{
 const all=body.trimEnd().split('\n')
 return [...all.slice(0,2),...all.slice(2).map(row=>{
  const cells=row.split('|').map(s=>s.trim()),files=cells[1].split(', ')
  files.forEach(f=>listed.add(f))
  const sizes=files.map(f=>fs.existsSync(path.join(root,f))?count(f):(problems.push('missing file: '+f),0))
  return '| '+cells[1]+' | '+sizes.join(', ')+' | '+cells[3]+' |'
 })].join('\n')+'\n'
})
for(const f of fs.readdirSync(root))if(f.endsWith('.js')&&!listed.has(f))problems.push('add a row for '+f)
fs.writeFileSync(path.join(root,'AGENTS.md'),doc)
console.log(problems.length?problems.join('\n'):'Code map is up to date.')
process.exitCode=problems.length?1:0
