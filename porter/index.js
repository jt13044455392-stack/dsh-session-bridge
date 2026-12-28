import { discover,loadConversation } from './sources.js'
import {createHash} from 'node:crypto'
import {isAbsolute} from 'node:path'
import {stat,realpath} from 'node:fs/promises'

export const name='dsh-conversation-porter'
export const inject=['webServer','workspaceRegistry','sessionPersistence','sessionData','sessionProjections','sessionProjectionCache']
export function identity(key,ws){
  return 'session-porter-'+createHash('sha256').update(JSON.stringify([key,ws])).digest('hex').slice(0,32)
}
export function makeSeed(id,row,groups){
  const seed=[]
  const stamp=n=>Number.isSafeInteger(Math.trunc(n))&&n>0?Math.trunc(n):0
  let clock=stamp(groups[0]?.users[0].t)||stamp(row.date)||Date.now()
  const createdAt=clock
  function emit(type,data,t,surface=false){
    clock=Math.max(clock,stamp(t))
    seed.push({type,data,time:clock,seq:seed.length,...(surface?{surfaceOp:'append'}:{})})
  }
  let turn=0
  for(const g of groups){
    const t=g.users[0].t
    ++turn
    emit('turn/start',{turn},t)
    const step={turn,step:1}
    emit('step/start',step,t)
    if(turn===1)emit('system/message',{...step,message:{id:id+':sys',role:'system',content:[],source:{kind:'system-prompt'}}},t,true)
    for(const [i,m] of g.users.entries()){
      emit('user/message',{id:id+':u'+turn+'-'+i,role:'user',content:[{type:'text',text:m.text}],source:{kind:'user'}},m.t,true)
    }
    if(g.answers.length){
      const provider=row.source==='Codex'?'codex':'antigravity'
      emit('assistant/message',{...step,stream:[],message:{id:id+':a'+turn,role:'assistant',content:[{type:'text',text:g.answers.map(a=>a.text).join('\n\n')}],source:{kind:'model',provider,model:provider}}},g.answers.at(-1).t,true)
    }
    emit('step/end',step)
    emit('turn/end',{turn,reason:{kind:'completed'}})
  }
  emit('session/title',{title:row.title,messageSeqs:[],source:{kind:'user'}})
  emit('session/end-seed',{})
  return {seed,createdAt}
}
function workspacePath(reg,ws){
  return reg.environments.mainDirectory(ws.defaultEnvironmentId)
}
export async function save(ctx,ws,row,groups){
  const reg=ctx.workspaceRegistry,id=identity(row.key,ws.id)
  if(ws.sessionIds.includes(id))return {status:'skipped',id}
  const cwd=workspacePath(reg,ws)
  if(!cwd||!isAbsolute(cwd)||!(await stat(cwd)).isDirectory())throw Error('工作区目录不可用')
  const {createdAt,seed}=makeSeed(id,row,groups)
  const meta={id,version:4,createdAt,cwd,agentPreset:'standard',delegationDepth:0,isSeeded:false}
  // Use DSH's writer and projection cache. Never edit the workspace registry or an existing session file.
  let data
  try{
    data=await ctx.sessionData.create(meta,{seed})
    await data.flush()
    const result=ctx.sessionProjections.getProjections(data,ctx.sessionProjections.summaryKeys())
    if(result?.error)throw result.error
    await ctx.sessionProjectionCache.write({id,header:data.header,inheritedEventCount:data.inheritedEventCount,readonlyView:()=>data.readonlyView()})
  }catch(e){
    if(data||!/already exists|already owned/i.test(String(e)))throw e
    if(reg.resolveBySession(id))throw Error('此副本已移到其他工作区，请在会话管理中检查')
    // Opening in read mode returns a snapshot. Only a writer has close().
    const saved=await ctx.sessionData.open(id,{mode:'read'})
    const events=await saved.readEvents()
    if(saved.header.cwd!==cwd||events.at(-1)?.type!=='session/end-seed'||!events.some(e=>e.type==='session/title'&&e.data.title===row.title))throw Error('发现未挂接的同名记录，请先检查')
  }finally{if(data)await data.close()}
  await ws.attachSession(id)
  if(!ws.sessionIds.includes(id))throw Error('未能确认工作区归属')
  return {status:'imported',id,turns:groups.length}
}
export function controller(ctx,home){
  const reg=ctx.workspaceRegistry
  let rows=new Map(),busy=false
  const spaces=()=>reg.list().map(ws=>({id:ws.id,title:ws.title,path:workspacePath(reg,ws)}))
  const get=key=>{const r=rows.get(key);if(!r)throw Error('请重新扫描后再选择会话');return r}
  return async(cmd,payload={})=>{
    if(cmd==='scan'){
      const scan=discover(home)
      rows=new Map(scan.rows.map(r=>[r.key,r]))
      const targets=reg.list().map(ws=>[ws.id,new Set(ws.sessionIds)])
      return {notes:scan.notes,spaces:spaces(),rows:scan.rows.map(({files,db,...r})=>{
        const links={}
        for(const [wsId,ids] of targets){
          const id=identity(r.key,wsId)
          if(ids.has(id))links[wsId]=id
        }
        return {...r,used:Object.keys(links),links}
      })}
    }
    if(cmd==='preview'){
      const row=get(payload.key),groups=await loadConversation(row)
      const last=groups.at(-1)
      return {turns:groups.length,first:groups[0].users[0].text.slice(0,160),last:last.answers.at(-1)?.text.slice(-260)||'最后一条提问尚未得到回复'}
    }
    if(busy)throw Error('正在写入，请稍候')
    busy=true
    try{
      if(cmd==='workspace'){
        const path=payload.path?.trim()
        if(!path||!isAbsolute(path))throw Error('请输入已存在的文件夹绝对路径')
        const canonical=await realpath(path)
        if(!(await stat(canonical)).isDirectory())throw Error('所选路径不是文件夹')
        const ws=await reg.resolveByPath(canonical)||await reg.create(canonical,payload.title?.trim()||undefined)
        return {spaces:spaces(),id:ws.id}
      }
      if(cmd!=='import')throw Error('无效操作')
      const row=get(payload.key),ws=reg.get(payload.workspace)
      if(!ws||workspacePath(reg,ws)!==payload.path)throw Error('工作区已变化，请重新扫描')
      if(ws.sessionIds.includes(identity(row.key,ws.id)))return {status:'skipped',id:identity(row.key,ws.id)}
      const groups=await loadConversation(row)
      return await save(ctx,ws,row,groups)
    }finally{busy=false}
  }
}
export function apply(ctx){
  const call=controller(ctx)
  const path='/conversation-porter/api'
  ctx.effect(()=>ctx.webServer.register({kind:'exact',path,auth:'required',handler:async(req,res,peer)=>{
    function send(code,obj){
      res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'})
      res.end(JSON.stringify(obj))
    }
    if(peer?.principal?.kind!=='owner'||req.method!=='POST'||req.headers['x-porter']!=='1'||req.headers['sec-fetch-site']==='cross-site')return send(403,{error:'仅可在本人 DSH 窗口内使用'})
    try{
      let str=''
      req.setEncoding('utf8')
      for await(const s of req){str+=s;if(str.length>16384)throw Error('请求过大')}
      const {cmd,...params}=JSON.parse(str)
      send(200,await call(cmd,params))
    }catch(e){send(400,{error:e.message||'无法完成操作'})}
  }}))
}
