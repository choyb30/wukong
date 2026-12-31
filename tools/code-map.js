// Developer tool, for the notes in docs/guide.
// node tools/code-map.js        checks that every name and file in the notes still exists, and every .js file has a note
// node tools/code-map.js WORD   prints the app.js systems that match, with their line numbers now, and the notes about WORD
const fs=require('fs'),path=require('path')
const root=path.resolve(__dirname,'..'),guide=path.join(root,'docs/guide'),read=f=>fs.readFileSync(path.join(root,f),'utf8')
const FIRST_PAGE=6000 // AGENTS.md is read by every job: keep it under this many characters
const code=read('app.js'),lines=code.trimEnd().split('\n'),problems=[],starts=new Map()
lines.forEach((line,i)=>{
 const m=line.match(/^(?:async )?(?:function|const|let|var|class) ([\w$]+)/)
 if(m&&!starts.has(m[1]))starts.set(m[1],i+1)
})
// Each app.js row starts at its first name and ends where the next row starts.
const rows=read('docs/guide/app-map.md').split('\n').filter(l=>l.startsWith('| ')&&l.includes('`')).map(row=>{
 const names=[...row.split('|')[2].matchAll(/`([^`]+)`/g)].map(m=>m[1])
 return {row,names,at:starts.get(names[0])||0}
}).sort((a,b)=>a.at-b.at)
rows.forEach((r,i)=>r.end=(rows[i+1]?.at||lines.length+1)-1)
const notes=fs.readdirSync(guide).filter(f=>f.endsWith('.md')&&f!=='app-map.md').flatMap(f=>read('docs/guide/'+f).split('\n').map((text,i)=>({f,i:i+1,text})))
const word=process.argv.slice(2).join(' ').toLowerCase()
if(word){
 for(const r of rows)if(r.row.toLowerCase().includes(word))console.log('app.js '+r.at+'-'+r.end+' '+r.row)
 if(starts.has(process.argv[2]))console.log('app.js '+starts.get(process.argv[2])+' '+process.argv[2])
 for(const n of notes)if(n.text.toLowerCase().includes(word))console.log('docs/guide/'+n.f+':'+n.i+' '+n.text.slice(0,160))
}else{
 for(const r of rows){
  for(const n of r.names)if(!new RegExp('(^|[^\\w$])'+n.replace(/\$/g,'\\$')+'($|[^\\w$])').test(code))problems.push('not in app.js: '+n)
  if(!r.at)problems.push('app-map.md: a row must start with a top-level name: '+r.names[0])
 }
 const listed=new Set(['app.js'])
 for(const n of notes){
  const m=n.text.match(/^- \*\*([^*]+)\*\*:/)
  if(m)for(const f of m[1].split(', ')){listed.add(f);if(!fs.existsSync(path.join(root,f)))problems.push(n.f+': missing file '+f)}
 }
 for(const f of fs.readdirSync(root))if(f.endsWith('.js')&&!listed.has(f))problems.push('add a note in docs/guide for '+f)
 const size=read('AGENTS.md').length
 if(size>FIRST_PAGE)problems.push('AGENTS.md is '+size+' characters, keep it under '+FIRST_PAGE+': move details to docs/guide')
 console.log(problems.length?problems.join('\n'):'The notes are up to date.')
 process.exitCode=problems.length?1:0
}
