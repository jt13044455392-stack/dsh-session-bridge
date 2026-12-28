window.__ModuleLoader__.load({
 id:'dsh-conversation-porter',
 factory(require){
  const React=require('react')
  let services
  async function call(cmd,args={}){
    const r=await fetch('/conversation-porter/api',{method:'POST',headers:{'Content-Type':'application/json','X-Porter':'1'},body:JSON.stringify({cmd,...args})})
    const data=await r.json()
    if(!r.ok||data.error)throw Error(data.error||'DSH 服务不可用')
    return data
  }
  // A stored session and a sidebar entry are separate in DSH. Refresh both stores,
  // including after a hot update when no new import will be submitted.
  async function syncSidebar(){
    const ctx=services
    await ctx.sessions.refresh()
    await ctx.workspaces.refresh?.()
  }
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
  function inLists(id,workspace){
    const sessions=services.sessions.list.getSnapshot()
    const workspaces=services.workspaces.list.getSnapshot()
    return !!sessions?.byId?.[id]&&!!workspaces?.items?.some(w=>(w.workspaceId??w.id)===workspace&&w.sessionIds?.includes(id))
  }
  async function verify(entries){
    for(const delay of [0,350,1000]){
      if(delay)await wait(delay)
      try{await syncSidebar();if(entries.every(([id,ws])=>inLists(id,ws)))return true}catch{}
    }
    return false
  }
  function open(dlg){
    if(!dlg?.isConnected||dlg.open)return
    const document=dlg.ownerDocument
    dlg.innerHTML='<style>'+
    '#conversation-porter{--line:var(--dsw-alias-border-l2);--shade:var(--dsw-alias-bg-layer-2);--brand:var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-overlay);width:min(850px,94vw);height:min(690px,88dvh);margin:auto;border:1px solid var(--line);border-radius:18px;box-shadow:0 20px 80px var(--dsw-alias-border-l1);padding:0;font:14px/1.5 system-ui,sans-serif;text-align:start;white-space:normal;overflow:auto}'+
    '#conversation-porter::backdrop{background:color-mix(in srgb,var(--dsw-alias-label-primary) 23%,transparent)}'+
    '#conversation-porter :focus-visible{outline:2px solid var(--brand);outline-offset:2px}'+
    '#conversation-porter *{box-sizing:border-box}'+
    '#conversation-porter main{display:flex;flex-direction:column;height:100%;padding:20px 24px;gap:13px}'+
    '#conversation-porter .bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap}'+
    '#conversation-porter .fill{flex:1;min-width:0}'+
    '#conversation-porter strong{font-size:19px;font-weight:630}'+
    '#conversation-porter :is(button,select,input:not([type=checkbox])){font:inherit;color:inherit;background:transparent;border:1px solid var(--line);border-radius:8px;padding:6px 10px;min-height:32px}'+
    '#conversation-porter option{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-overlay)}'+
    '#conversation-porter button{cursor:pointer}#conversation-porter button:hover{background:var(--shade)}'+
    '#conversation-porter :disabled{opacity:.5;cursor:default}#conversation-porter button.primary{background:color-mix(in srgb,var(--brand) 12%,transparent);color:var(--brand);border-color:var(--brand);padding:8px 18px}#conversation-porter button.primary:enabled:hover{background:color-mix(in srgb,var(--brand) 20%,transparent)}'+
    '#conversation-porter input[type=checkbox]{accent-color:var(--brand);width:15px;height:15px;margin:0;vertical-align:middle;flex:none}'+
    '#conversation-porter .small{font-size:12px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}'+
    '#conversation-porter .list{overflow:auto;min-height:110px;flex:1;border-block:1px solid var(--line);overscroll-behavior:contain}'+
    '#conversation-porter .entry{padding:11px 4px;display:grid;grid-template-columns:minmax(0,1fr) auto minmax(108px,22%);align-items:center;gap:10px;border-bottom:1px solid var(--line)}'+
    '#conversation-porter .entry:hover{background:var(--shade)}#conversation-porter .entry select{width:100%;font-size:12px}'+
    '#conversation-porter .entry label{display:flex;align-items:center;gap:12px;cursor:pointer}'+
    '#conversation-porter .clip{white-space:nowrap;text-overflow:ellipsis;overflow:hidden}'+
    '#conversation-porter .entry button{font-size:12px;border:0}#conversation-porter .entry button.jump{color:var(--brand);background:color-mix(in srgb,var(--brand) 10%,transparent)}'+
    '#conversation-porter .msg{font-size:12px;overflow:auto;max-height:68px;white-space:pre-wrap;overflow-wrap:anywhere}'+
    '#conversation-porter .warn{color:var(--dsw-alias-state-warn-primary)}#conversation-porter .ok{color:var(--dsw-alias-state-success-primary)}'+
    '#conversation-porter .peek{grid-column:1/-1;white-space:pre-wrap;background:var(--shade);border-radius:8px;padding:12px;max-height:175px;overflow:auto;font-size:13px;overflow-wrap:anywhere}'+
    '#conversation-porter [hidden]{display:none!important}'+
    '@media(max-width:560px){#conversation-porter main{padding:12px;gap:9px}#conversation-porter .entry{grid-template-columns:minmax(0,1fr) auto}#conversation-porter .entry select{grid-column:1/-1}#conversation-porter #search{min-width:140px}}'+
    '</style><main>'+
    '<div class="bar"><strong class="fill">会话迁移</strong><button id="reload">刷新</button><button id="close" aria-label="关闭">✕</button></div>'+
    '<div><div class="bar"><label for="dest">导入到</label><select class="fill" id="dest"></select><button id="add">＋ 工作区</button></div><div class="small" id="path"></div></div>'+
    '<div class="bar" id="editor" hidden><input id="folder" class="fill" aria-label="文件夹绝对路径" placeholder="已有文件夹的完整路径"><input id="name" aria-label="工作区名称（可选）" style="width:128px" placeholder="名称（可选）"><button id="create">添加</button></div>'+
    '<div class="bar"><select id="source" aria-label="来源"><option value="">全部来源</option><option>Codex</option><option>Antigravity</option></select><input id="search" class="fill" type="search" aria-label="搜索原名、对话 ID 或项目路径" placeholder="搜索原名、对话 ID 或项目路径"><label><input type="checkbox" id="all"> 全选当前结果</label></div>'+
    '<div class="bar small"><span class="fill" id="total"></span><span>每条可单独指定工作区</span></div>'+
    '<progress id="progress" aria-label="迁移进度" hidden style="width:100%;accent-color:var(--brand)"></progress><div class="list" id="list"></div>'+
    '<div role="status" class="msg" id="notice"></div>'+
    '<div class="bar"><span class="fill small" id="summary">只复制问答正文，保留原名。不会修改源对话。</span><button id="cancel" hidden>停止后续导入</button><button id="run" class="primary" disabled>导入所选</button></div></main>'
    const controls=new Map(Array.from(dlg.querySelectorAll('[id]'),el=>[el.id,el]))
    const $=id=>controls.get(id)
    const active=()=>dlg.isConnected&&dlg.open&&dlg.querySelector('#list')===$('list')
    const node=(tag,text,cls='')=>{const el=document.createElement(tag);el.textContent=text;el.className=cls;return el}
    const option=(title,val)=>{const el=node('option',title);el.value=val;return el}
    let rows=[],spaces=[],visible=[],busy=false,stop=false,notes=''
    const chosen=new Set(),override=new Map(),states=new Map()
    const dest=r=>override.get(r.key)||$('dest').value
    const used=r=>r.used.includes(dest(r))
    const match=r=>(!$('source').value||r.source.startsWith($('source').value))&&[r.title,r.key,r.cwd].join(' ').toLowerCase().includes($('search').value.trim().toLowerCase())
    function message(txt,alert=false){$('notice').textContent=txt;$('notice').className='msg'+(alert?' warn':'')}
    function spaceOptions(el,defaultLabel){
      el.replaceChildren(option(defaultLabel,''))
      for(const w of spaces){
        let o=option(w.title||w.path,w.id);o.title=w.path;el.append(o)
      }
    }
    function setSpaces(list,id){spaces=list;spaceOptions($('dest'),'选择目标工作区');if(list.some(w=>w.id===id))$('dest').value=id}
    const available=r=>!r.issue&&!used(r)
    function update(){
      const selected=rows.filter(r=>chosen.has(r.key))
      const missing=selected.filter(r=>!dest(r)).length
      $('run').textContent='导入所选 ('+selected.length+')'
      $('run').disabled=busy||!selected.length||!!missing
      const options=visible.filter(available)
      const n=options.filter(r=>chosen.has(r.key)).length
      $('all').checked=n>0&&n===options.length
      $('all').indeterminate=n>0&&n<options.length
      $('all').disabled=busy||!options.length
      $('total').textContent='共 '+visible.length+' 条 · 已选 '+selected.length+(selected.length>n?'（含筛选外 '+(selected.length-n)+' 条）':'')
      $('path').textContent=spaces.find(w=>w.id===$('dest').value)?.path||''
      if(!busy)$('summary').textContent=missing?'请为 '+missing+' 条会话选择工作区':'保留原名和问答正文，不复制附件、工具记录或系统指令。'
    }
    function render(){
      visible=rows.filter(match)
      for(const r of rows)if(!available(r))chosen.delete(r.key)
      const frag=document.createDocumentFragment()
      for(const r of visible){
        const box=node('div','','entry'),label=node('label',''),check=node('input','')
        check.type='checkbox';check.checked=chosen.has(r.key);check.disabled=busy||!available(r)
        check.onchange=()=>{if(check.checked)chosen.add(r.key);else chosen.delete(r.key);update()}
        const info=node('div','','fill'),title=node('div',r.title||'未取得原名','clip')
        title.title=(r.title||'')+'\n'+r.id
        const existing=used(r)?dest(r):(!dest(r)&&r.used.length===1?r.used[0]:null)
        const present=existing&&r.links?.[existing]
        const existingName=spaces.find(w=>w.id===existing)?.title
        const status=r.issue||states.get(r.key)||(existing?'已导入 · '+existingName:(r.used.length&&!dest(r)?'已导入多个工作区，请选择目标查看':''))
        const meta=node('div',r.source+' · '+new Date(r.date).toLocaleDateString()+(r.archived?' · 已归档':'')+(status?' · '+status:''),'small '+(status?(existing?'ok':'warn'):''))
        info.append(title,meta);label.append(check,info)
        const peek=node('button','预览'),sel=node('select','')
        spaceOptions(sel,'跟随上方选择');sel.value=override.get(r.key)||'';sel.disabled=busy
        sel.setAttribute('aria-label','单独指定工作区 '+r.title)
        sel.onchange=()=>{const i=visible.indexOf(r);override.set(r.key,sel.value);states.delete(r.key);render();$('list').children[i]?.querySelector('select')?.focus({preventScroll:true})}
        peek.disabled=busy||!!r.issue
        peek.onclick=async()=>{
          if(box.querySelector('.peek')){box.querySelector('.peek').remove();peek.textContent='预览';return}
          const p=node('div','读取中…','peek');box.append(p);peek.textContent='收起'
          try{const v=await call('preview',{key:r.key});p.textContent=r.title+'\n'+r.id+' · '+v.turns+' 轮\n首条提问　'+v.first+'\n末轮回复　'+v.last}
          catch(e){p.textContent=e.message}
        }
        if(present){
          const jump=node('button','打开')
          jump.className='jump'
          jump.title='在「'+existingName+'」中打开'
          jump.disabled=busy
          jump.onclick=async()=>{
            jump.disabled=true
            try{
              if(!inLists(present,existing))await verify([[present,existing]])
              if(!active())return
              services.uiWorkspace.openSession(present)
              dlg.close()
            }catch(e){message('未打开会话，请刷新列表。'+e.message,true);jump.disabled=false}
          }
          box.append(label,jump,sel)
        }else box.append(label,peek,sel)
        frag.append(box)
      }
      if(!visible.length&&!busy)frag.append(node('p','没有匹配的会话。','small'))
      $('list').replaceChildren(frag);update()
    }
    function lock(v){
      busy=v
      $('progress').hidden=!v
      $('progress').removeAttribute('value')
      for(const k of ['dest','search','source','add','reload','create','close','folder','name'])$(k).disabled=v
      render()
    }
    async function refresh(){
      if(busy)return
      lock(true);message('正在读取本地对话索引…')
      try{
        const scan=await call('scan');rows=scan.rows;notes=scan.notes.join('\n')
        try{await syncSidebar()}catch{notes+='\n侧栏暂未同步，已导入的记录可点「打开」。'}
        setSpaces(scan.spaces,$('dest').value)
        const current=new Set(rows.map(r=>r.key))
        for(const key of chosen)if(!current.has(key))chosen.delete(key)
        for(const [key,id] of override)if(!current.has(key)||!spaces.some(w=>id===w.id)){
          override.delete(key)
          if(id&&chosen.delete(key))notes+='\n目标工作区已失效，对应会话已取消勾选。'
        }
        states.clear();message(notes)
      }catch(e){message('扫描未完成　'+e.message,true)}
      finally{if(active()){lock(false);$('dest').focus()}}
    }
    $('add').onclick=()=>{$('editor').hidden=!$('editor').hidden;if(!$('editor').hidden)$('folder').focus()}
    $('create').onclick=async()=>{
      lock(true)
      try{const data=await call('workspace',{path:$('folder').value,title:$('name').value});setSpaces(data.spaces,data.id);states.clear();$('editor').hidden=true;message('已选择工作区')}
      catch(e){message(e.message,true)}finally{lock(false)}
    }
    $('all').onchange=()=>{for(const r of visible.filter(available))$('all').checked?chosen.add(r.key):chosen.delete(r.key);render()}
    $('search').oninput=()=>{render();$('list').scrollTop=0}
    $('source').onchange=()=>{render();$('list').scrollTop=0}
    $('dest').onchange=()=>{states.clear();render()}
    $('close').onclick=()=>dlg.close()
    $('reload').onclick=refresh
    $('cancel').onclick=()=>{stop=true;$('cancel').disabled=true}
    $('run').onclick=async()=>{
      const tasks=rows.filter(r=>chosen.has(r.key)).map(r=>[r,spaces.find(w=>w.id===dest(r))])
      if(busy||!tasks.length||tasks.some(t=>!t[1]))return
      stop=false;lock(true);$('cancel').hidden=false;$('cancel').disabled=false;$('cancel').focus()
      $('progress').max=tasks.length;$('progress').value=0
      let ok=0,skip=0,fail=0
      const written=[]
      for(const [r,w] of tasks){
        if(!active())return
        if(stop)break
        $('summary').textContent=(ok+skip+fail+1)+' / '+tasks.length+'　'+w.title
        message('正在导入　'+r.title)
        try{
          const x=await call('import',{key:r.key,workspace:w.id,path:w.path})
          x.status==='imported'?ok++:skip++
          r.links??={};r.links[w.id]=x.id;written.push([x.id,w.id])
          r.used.push(w.id);chosen.delete(r.key);states.set(r.key,x.status==='skipped'?'已存在':'已导入 · '+x.turns+' 轮')
        }catch(e){fail++;states.set(r.key,e.message)}
        $('progress').value=ok+skip+fail
      }
      let sync=false
      if(active()&&(ok||skip))sync=await verify(written)
      if(!active())return
      $('cancel').hidden=true;lock(false);$('close').focus()
      message('已导入 '+ok+' 条，已存在 '+skip+' 条，失败 '+fail+' 条。'+(stop?'已停止后续导入。':'')+(ok?(sync?'在目标工作区打开即可续聊。':'已保存，侧栏同步待确认。可直接点「打开」。'):'')+(fail?'请查看对应行的说明。':''),!!fail)
    }
    dlg.oncancel=e=>{if(busy)e.preventDefault()}
    dlg.onclose=()=>{if(!dlg.open){stop=true;dlg.oncancel=dlg.onclose=null;dlg.replaceChildren()}}
    dlg.showModal();void refresh()
  }
  function Footer({wide}){
    return React.createElement('div',{style:{flex:'0 0 auto',minWidth:wide?105:34}},
      React.createElement('button',{type:'button',title:'会话迁移 · Codex / Antigravity','aria-label':'会话迁移','aria-haspopup':'dialog',onClick:event=>open(event.currentTarget.nextElementSibling),style:{cursor:'pointer',width:'100%',minHeight:40,border:0,display:'flex',gap:9,padding:wide?'8px 12px':'8px 0',justifyContent:wide?'flex-start':'center',alignItems:'center',color:'inherit',background:'transparent',fontSize:14}},
        React.createElement('svg',{'aria-hidden':true,width:17,height:17,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.7,strokeLinecap:'round',strokeLinejoin:'round'},React.createElement('path',{d:'M12 3v12m-5-5 5 5 5-5M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5'})),wide?'会话迁移':null),
      React.createElement('dialog',{id:'conversation-porter','aria-label':'会话迁移'}))
  }
  return {inject:['slots','sessions','workspaces','uiWorkspace'],apply(ctx){
    services=ctx
    ctx.effect(()=>{
      const timer=setTimeout(()=>{void syncSidebar().catch(()=>{})},750)
      return ()=>clearTimeout(timer)
    })
    ctx.slots.inject('sidebar.footer.action',()=>ctx.slots.register({name:'sidebar.footer.action',id:'porter-migration',label:'会话迁移',order:28},Footer))
  }}
 }
})
