import { DatabaseSync } from 'node:sqlite'
import { readFileSync, readdirSync, statSync, existsSync, createReadStream } from 'node:fs'
import { join, basename } from 'node:path'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { createZstdDecompress } from 'node:zlib'
import { createInterface } from 'node:readline'
import { pipeline } from 'node:stream/promises'
import { PassThrough } from 'node:stream'

const uuid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i
function entries(folder) {
  try { return readdirSync(folder,{withFileTypes:true}) } catch(e){if(e.code==='ENOENT')return [];throw e}
}
function sql(file, query, ...args) {
  if (!existsSync(file)) return []
  const db=new DatabaseSync(file,{readOnly:true,allowExtension:false})
  try { return db.prepare(query).all(...args) } finally { db.close() }
}
function time(v){return typeof v==='number'?v:Date.parse(v)||0}
const exact=s=>typeof s==='string'&&s.trim()?s:''
function missing(row){if(!row.title)row.issue='未找到原始标题，请先在原应用中命名';return row}
function codex(root,notes) {
  const names=new Map(), state=new Map(), groups=new Map()
  const idx=join(root,'session_index.jsonl')
  if (existsSync(idx)) for(const line of readFileSync(idx,'utf8').split('\n')){
    if(!line.trim())continue
    try{const r=JSON.parse(line)
      if(exact(r.thread_name)&&(!names.has(r.id)||time(r.updated_at)>=time(names.get(r.id).updated_at)))names.set(r.id,r)
    }catch{}
  }
  const file=entries(root).map(e=>e.name).filter(s=>/^state_\d+\.sqlite$/.test(s)).sort((a,b)=>b.localeCompare(a,'en',{numeric:true}))[0]
  if(file)try{for(const t of sql(join(root,file),'SELECT id,title,source,archived,updated_at,cwd FROM threads'))state.set(t.id,t)}
  catch {notes.push('Codex 状态库暂不可读，使用标题索引。')}
  function walk(folder,archived,depth=0){
    for(const e of entries(folder)){
      const f=join(folder,e.name)
      if(e.isDirectory() && depth<5){walk(f,archived,depth+1);continue}
      if(!e.isFile())continue
      const m=/^rollout-(.+?)-([a-f0-9-]{36})(?:_([a-f0-9-]{36}))?\.jsonl(?:\.zst)?$/i.exec(e.name)
      if(!m||!uuid.test(m[2]))continue
      const id=m[2],t=state.get(id),name=names.get(id)?.thread_name
      if(/subagent|guardian_review|automation/i.test(t?.source||'')||(!name&&!t))continue
      // A single Codex state database can contain both seconds and milliseconds.
      const updated=Number(t?.updated_at)||0
      const g=groups.get(id)||{key:'codex:'+id,id,source:'Codex',title:name||exact(t?.title),pages:new Map(),cwd:t?.cwd||'',archived:t?!!t.archived:archived,date:updated<1e11?updated*1000:updated}
      const stamp=statSync(f).mtimeMs,k=m[3]||id
      if(!g.pages.has(k)||g.pages.get(k).stamp<stamp)g.pages.set(k,{f,stamp})
      groups.set(id,g)
    }
  }
  walk(join(root,'sessions'),false);walk(join(root,'archived_sessions'),true)
  const missingFiles=[...state.values()].filter(t=>['vscode','cli'].includes(t.source)&&!groups.has(t.id)).length
  if(missingFiles)notes.push('Codex 索引另有 '+missingFiles+' 条未找到本地记录文件。')
  return [...groups.values()].map(({pages,...g})=>{
    const files=[...pages.values()].sort((a,b)=>basename(a.f).localeCompare(basename(b.f)))
    return missing({...g,files:files.map(f=>f.f),date:g.date||Math.floor(files.at(-1).stamp)})
  })
}
// Only length-delimited fields and numeric tags used by Antigravity's local summaries and visible steps.
function tags(buf){
  const values=[];let pos=0
  function num(){
    let n=0
    for(let i=0;i<10&&pos<buf.length;i++){const v=buf[pos++];n+=(v&127)*2**(7*i);if(v<128)return n}
    throw Error('无效字段')
  }
  if(!buf)return values
  const b=Buffer.from(buf)
  while(pos<b.length){
    const tag=num(),wire=tag%8,id=Math.floor(tag/8)
    if(!id)throw Error('无效标记')
    if(!wire){values.push([id,num()]);continue}
    const n=wire===2?num():wire===1?8:wire===5?4:-1
    if(n<0||pos+n>b.length)throw Error('不完整的字段')
    if(wire===2)values.push([id,b.subarray(pos,pos+n)])
    pos+=n
  }
  return values
}
const field=(buf,k)=>tags(buf).find(([n])=>n===k)?.[1]
const str=(buf,k)=>field(buf,k)?.toString('utf8')||''
function workspacePaths(value){
  if(!exact(value))return ''
  let paths
  try{paths=JSON.parse(value)}catch{paths=value}
  return (Array.isArray(paths)?paths:[paths]).filter(exact).map(uri=>{
    if(/^file:\/\//i.test(uri))try{return fileURLToPath(uri)}catch{}
    return uri
  }).join(' · ')
}
function ag(base,notes,home,kind){
  const summaries=new Map(),extra=new Map(),items=[]
  try{
    for(const s of sql(join(base,'conversation_summaries.db'),'SELECT conversation_id,title,raw_summary,last_modified_time,workspace_uris FROM conversation_summaries')){
      let raw=''
      try{raw=str(s.raw_summary,1)}catch{}
      summaries.set(s.conversation_id,{title:exact(s.title)||exact(raw),date:time(s.last_modified_time),cwd:workspacePaths(s.workspace_uris)})
    }
  }catch{notes.push(kind+' 的标题库暂不可读')}
  const ide=kind==='antigravity-ide',app=ide?'Antigravity IDE':'Antigravity'
  try{
    const roots=['Library/Application Support','AppData/Roaming']
    if(process.platform==='win32')roots.reverse()
    const state=roots.map(root=>join(home,root,app,'User/globalStorage/state.vscdb')).find(existsSync)
    const enc=state&&sql(state,'SELECT value FROM ItemTable WHERE key=?','antigravityUnifiedStateSync.trajectorySummaries')[0]?.value
    if(enc)for(const [n,b] of tags(Buffer.from(enc,'base64')))if(n===1){
      const id=str(b,1),summary=Buffer.from(str(field(b,2),1),'base64')
      extra.set(id,str(summary,1))
    }
  }catch{notes.push(app+' 编辑器索引不可读')}
  const ids=new Set([...entries(join(base,'brain')).filter(e=>e.isDirectory()).map(e=>e.name),...entries(join(base,'conversations')).filter(e=>e.isFile()&&e.name.endsWith('.db')).map(e=>e.name.slice(0,-3))])
  for(const id of ids){
    if(!uuid.test(id))continue
    const dir=join(base,'brain',id,'.system_generated/logs'), db=join(base,'conversations',id+'.db')
    const s=summaries.get(id)||{}
    const info=join(base,'annotations',id+'.pbtxt')
    const annot=existsSync(info)?readFileSync(info,'utf8'):''
    let name=''
    try{const m=/(?:^|\s)title:\s*("(?:[^"\\]|\\.)*")/.exec(annot);if(m)name=JSON.parse(m[1])}catch{}
    const files=['transcript_full.jsonl','transcript.jsonl'].map(x=>join(dir,x)).filter(f=>existsSync(f)&&statSync(f).size>0)
    // The chunk files can end mid-line. Prefer the assembled transcript, then the step DB.
    const statfile=files[0]||db
    if(!existsSync(statfile)||(!summaries.has(id)&&!name&&!extra.has(id)&&!existsSync(db)))continue
    items.push(missing({key:kind+':'+id,source:app,id,title:exact(name)||s.title||exact(extra.get(id)),date:s.date||Math.floor(statSync(statfile).mtimeMs),cwd:s.cwd||'',archived:/\barchived:\s*true/.test(annot),files,db}))
  }
  return items
}
export function discover(home=homedir()){
  const rows=[],notes=[]
  try{rows.push(...codex(home===homedir()&&process.env.CODEX_HOME||join(home,'.codex'),notes))}catch(e){notes.push('Codex 扫描失败：'+e.message)}
  for(const kind of ['antigravity','antigravity-ide','antigravity-cli']){
    const root=join(home,'.gemini',kind)
    if(existsSync(root))try{rows.push(...ag(root,notes,home,kind))}catch(e){notes.push(kind+' 扫描失败：'+e.message)}
  }
  return {rows:rows.sort((a,b)=>b.date-a.date),notes}
}
async function lines(file,fn){
  const out=new PassThrough(),input=createReadStream(file)
  const stream=pipeline(input,...(file.endsWith('.zst')?[createZstdDecompress()]:[]),out)
  stream.catch(()=>{})
  const rl=createInterface({input:out,crlfDelay:Infinity})
  let i=0
  try{for await(const line of rl){
    i++; if(!line.trim())continue
    let row
    try{row=JSON.parse(line)}catch{throw Error(basename(file)+' 第 '+i+' 行不完整，请稍后重试')}
    fn(row)
  } await stream}finally{rl.close();out.destroy();input.destroy()}
}
function plain(t){
  return t.replace(/<oai-mem-citation>[\s\S]*?<\/oai-mem-citation>/g,'').trim()
}
async function readCodex(row){
  const messages=[]
  for(const f of row.files){
    await lines(f,r=>{
      const p=r.payload
      if(r.type==='session_meta'&&p.id!==row.id)throw Error('分段 ID 不一致')
      if(r.type==='event_msg'&&p?.type==='thread_rolled_back'){
        let n=p.num_turns
        while(n>0&&messages.length)if(messages.pop().role==='user')n--
      }
      if(r.type!=='response_item'||p?.type!=='message'||!['user','assistant'].includes(p.role))return
      if(p.role==='assistant'&&p.phase&&p.phase!=='final_answer')return
      let body=plain((p.content||[]).map(x=>x.type==='input_image'?'[原消息含图片，需在原应用查看]':x.text||'').join('\n'))
      if(!body||/^(<environment_context>|# AGENTS\.md instructions|<turn_aborted>|<system-reminder>|<permissions instructions>|<collaboration_mode>|<subagent_notification>)/.test(body))return
      if(body.startsWith('<send_user_message_question_reply>')){
        const data=JSON.parse(body.slice(body.indexOf('>')+1,body.lastIndexOf('<')))
        body=data.map(i=>'追问：'+i.question+'\n我的回答：'+i.answer).join('\n\n')
      }
      if(p.role==='user'&&messages.at(-1)?.role==='user'&&messages.at(-1).text===body)return
      messages.push({role:p.role,text:body,t:time(r.timestamp)})
    })
  }
  return messages
}
async function readAg(row){
  const steps=new Map()
  function put(index,user,body,t){
    if(typeof body!=='string'||!Number.isInteger(index))return
    const raw=user?(/<USER_REQUEST>([\s\S]*?)<\/USER_REQUEST>/.exec(body)?.[1]??body):body
    const text=plain(raw)
    if(!text||steps.has(index))return
    steps.set(index,{role:user?'user':'assistant',text,t})
  }
  for(const f of row.files) await lines(f,x=>{
    if(x.type==='USER_INPUT'||x.type==='PLANNER_RESPONSE')put(x.step_index,x.type==='USER_INPUT',x.content,time(x.created_at))
  })
  if(existsSync(row.db)){
    const rows=sql(row.db,'SELECT idx, step_type, step_payload FROM steps WHERE step_type IN (14,15) ORDER BY idx')
    for(const r of rows){
      if(steps.has(r.idx))continue
      const user=r.step_type===14,body=field(r.step_payload,user?19:20)
      const ts=field(field(r.step_payload,5),1)
      put(r.idx,user,user?str(body,2):str(body,8)||str(body,1),Number(field(ts,1)||0)*1000)
    }
  }
  return [...steps].sort(([a],[b])=>a-b).map(([,m])=>m)
}
export async function loadConversation(row){
  if(row.issue)throw Error(row.issue)
  const messages=await (row.source==='Codex'?readCodex:readAg)(row)
  const groups=[]
  for(const m of messages){
    if(m.role==='user'){
      if(!groups.length||groups.at(-1).answers.length)groups.push({users:[],answers:[]})
      groups.at(-1).users.push(m)
    }else if(groups.length)groups.at(-1).answers.push(m)
  }
  if(!groups.length)throw Error('未找到用户提问')
  if(!groups.some(g=>g.answers.length))throw Error('没有可读的助手回复')
  return groups
}
