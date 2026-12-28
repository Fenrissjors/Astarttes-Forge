(function(){
'use strict';
const feed='https://raw.githubusercontent.com/Fenrissjors/Astarttes-Forge/offline-beta/offline/';
const valid=v=>typeof v==='string' && /^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(v);
function newer(a,b){
  if(!valid(a)||!valid(b))return false;
  const x=a.split('.').map(Number), y=b.split('.').map(Number);
  for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]>y[i];
  return false;
}
function validate(m){
  if(!m || !valid(m.version) || m.channel!=='offline-beta' || !/^[a-f0-9]{64}$/.test(m.sha256) ||
     !Array.isArray(m.history) || m.history[0]?.version!==m.version ||
     !m.history.every(x=>valid(x.version)&&typeof x.notes==='string'))throw Error('Invalid release information');
  return m;
}
async function unpack(data,m){
  validate(m);
  const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',data));
  const sum=Array.from(bytes,v=>v.toString(16).padStart(2,'0')).join('');
  if(sum!==m.sha256)throw Error('Checksum mismatch');
  const html=await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  if(!html.includes('v'+m.version+' Beta - Offline')||!html.includes('\x3c/body>'))throw Error('Unexpected package');
  return html;
}
function rotate(old,next){return {active:next,previous:old.active}}
if(typeof module!=='undefined' && module.exports){module.exports={newer,validate,rotate,unpack};return}
const base=window.forgeBase;
const initial={active:base.version,previous:'4.3.0'};
const builtins={'4.3.0':window.forgeOriginal,[base.version]:window.forgeCurrent};
let db, current, record, candidate, busy=false;
function connect(){
  return new Promise((ok,fail)=>{
    const req=indexedDB.open('AstartesForgeOfflineUpdates',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('versions');
    req.onerror=()=>fail(req.error);
    req.onsuccess=()=>ok(req.result);
  });
}
function read(key){
  return new Promise((ok,fail)=>{
    const req=db.transaction('versions').objectStore('versions').get(key);
    req.onsuccess=()=>ok(req.result);
    req.onerror=()=>fail(req.error);
  });
}
async function getRelease(v){
  if(builtins[v])return {html:builtins[v],meta:base};
  const item=await read(v);
  if(!item||item.meta.version!==v)throw Error('Version missing');
  return {html:await unpack(item.data,item.meta),meta:item.meta};
}
async function switchTo(version,item){
  if(!db)throw Error('Storage unavailable');
  if(item)await unpack(item.data,item.meta);
  else await getRelease(version);
  await new Promise((ok,fail)=>{
    const tx=db.transaction('versions','readwrite'), store=tx.objectStore('versions');
    tx.oncomplete=ok;
    tx.onabort=()=>fail(tx.error);
    const req=store.get('state');
    req.onsuccess=()=>{
      if((req.result||initial).active!==record.active){tx.abort();return}
      if(item)store.put(item,version);
      store.put(rotate(record,version),'state');
    };
  });
  location.reload();
}
async function request(path,timeout){
  const res=await fetch(feed+path,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(timeout)});
  if(!res.ok)throw Error('Release unavailable');
  return res;
}
async function download(meta,report){
  const res=await request('forge-'+meta.version+'.bin',40000);
  const total=Number(meta.size||res.headers.get('content-length'))||0;
  const reader=res.body.getReader(), chunks=[];
  let size=0;
  for(;;){
    const {value,done}=await reader.read();
    if(done)break;
    size+=value.byteLength;
    if(size>16*1024*1024 || (total && size>total)){
      await reader.cancel();
      throw Error('Package too large');
    }
    chunks.push(value);
    report(size,total);
  }
  if(total && size!==total)throw Error('Incomplete package');
  return new Blob(chunks).arrayBuffer();
}
function controls(){
  const shell=document.createElement('div');
  shell.id='af-updates';
  shell.innerHTML='<small role="status"></small><button type="button">Updates</button>';
  document.querySelector('.points-box').before(shell);
  const dialog=document.createElement('dialog');
  dialog.id='af-history';
  dialog.innerHTML='<form method="dialog"><button style="float:right">Close</button></form><h2>Offline Beta</h2><p></p><button id="af-check">Check for Updates</button> <button id="af-install" hidden>Update and restart</button><h3>Release history</h3><section></section><hr><button id="af-back"></button><p>Switching versions reloads the app. Finish any edits first. Your roster and settings stay in this Edge profile.</p>';
  document.body.append(dialog);
  const stamp=document.createElement('small');
  const progress=document.createElement('progress');
  progress.hidden=true;
  progress.setAttribute('aria-label','Download progress');
  progress.style.cssText='width:100%;accent-color:#70b07a';
  dialog.querySelector('p').after(stamp,progress);
  stamp.style.cssText='display:block;color:#b9c9de;margin-bottom:16px';
  const style=document.createElement('style');
  style.textContent='#af-updates small::before{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:8px;background:var(--indicator,#d9a441)}#af-history section strong{color:#e8cc8b}#af-history section p{margin:4px 0 16px}#af-history{max-height:85vh;overflow:auto}#af-history progress[hidden]{display:none}';
  document.head.append(style);
  function checked(success){
    let last=success?Date.now():0;
    try{
      if(success)localStorage.setItem('afLastSuccessfulCheck',String(last));
      else last=Number(localStorage.getItem('afLastSuccessfulCheck'));
    }catch{}
    stamp.textContent='Last successful check: '+(last && Number.isFinite(last)?new Date(last).toLocaleString():'—');
  }
  checked(false);
  const button=id=>dialog.querySelector('#af-'+id);
  const status=(short,long)=>{shell.style.setProperty('--indicator',short==='Up to date'?'#65d691':short==='Offline'?'#99a5b6':'#e8bc67');shell.firstChild.textContent=short;dialog.querySelector('p').textContent='Installed v'+record.active+' · '+long};
  function historyList(meta){
    const area=dialog.querySelector('section');
    area.replaceChildren();
    for(const entry of meta.history){
      const h=document.createElement('strong'),p=document.createElement('p');
      h.textContent='v'+entry.version+(entry.version===record.active?' · installed':'');
      p.textContent=entry.notes;
      area.append(h,p);
    }
  }
  historyList(current.meta);
  shell.lastChild.onclick=()=>dialog.showModal();
  const back=button('back'),install=button('install'),check=button('check');
  back.textContent=(newer(record.previous,record.active)?'Return to v':'Roll back to v')+record.previous;
  function lock(value){
    busy=value;
    check.disabled=install.disabled=back.disabled=value||!db;
  }
  async function checkFeed(){
    if(busy)return;
    lock(true);
    status('Checking…','Checking GitHub for updates…');
    try{
      const meta=validate(await (await request('latest.json',9000)).json());
      checked(true);
      historyList(meta);
      candidate=newer(meta.version,record.active)?meta:null;
      install.hidden=!candidate;
      if(candidate)status('v'+meta.version+' available','Update available from GitHub. Download and verify before restart.');
      else status('Up to date','No newer release available.');
    }catch{
      candidate=null; install.hidden=true;
      status('Offline','Cannot check GitHub right now. You can keep working.');
    }finally{lock(false)}
  }
  async function change(rollback){
    if(busy || (!rollback&&!candidate))return;
    const target=rollback?record.previous:candidate.version;
    if(!confirm('Switch to v'+target+' and restart Astartes Forge?'))return;
    lock(true);
    status('Preparing…','Verifying v'+target+'…');
    try{
      if(rollback)await switchTo(target);
      else {
        progress.hidden=false;
        progress.removeAttribute('value');
        status('Downloading…','Downloading v'+target+'…');
        const data=await download(candidate,(size,total)=>{
          const kb=Math.ceil(size/1024)+' KB';
          if(total){progress.max=total;progress.value=size}
          status(total?Math.floor(100*size/total)+'%':kb,'Downloading v'+target+' · '+kb+(total?' / '+Math.ceil(total/1024)+' KB':''));
        });
        status('Verifying…','Verifying v'+target+' before restart…');
        await switchTo(target,{data,meta:candidate});
      }
    }catch{
      progress.hidden=true;
      status('Update failed','Could not verify or store this release. Your installed version is unchanged.');
      lock(false);
    }
  }
  check.onclick=checkFeed;
  install.onclick=()=>change(false);
  back.onclick=()=>change(true);
  if(db)checkFeed();
  else {lock(false);status('Local mode','Update storage unavailable. Check your Edge profile.')}
}
// Replace just the control panel in the existing offline host.
if(typeof window.forgeControls==='function'){
  const fallback=window.forgeControls;
  window.forgeControls=async function(){
    try{
      db=await connect();
      record=await read('state');
      if(!record || 'v'+record.active+' Beta - Offline'!==document.querySelector('.version-tag').textContent.trim())throw Error('Inactive release');
      current=await read(record.active);
      if(!current?.meta)throw Error('Missing metadata');
    }catch{db?.close();return fallback()}
    controls();
  };
  return;
}
// Host only
async function start(){
  try{
    db=await connect();
    record=await read('state')||initial;
    current=await getRelease(record.active);
  }catch{
    db=null;record=initial;current=await getRelease(base.version);
  }
  const styles='<style>#af-updates{display:flex;align-items:center;gap:12px;margin-left:auto;margin-right:22px}#af-updates small{color:#e8cc8b}#af-history{background:#172231;color:white;max-width:min(500px,80vw);border:1px solid #ad8b54;border-radius:12px;padding:24px}#af-history::backdrop{background:#0009}#af-history p{color:#c5cfdb;line-height:1.45}#af-history h3{margin-top:24px}#af-history button[hidden]{display:none}#af-history hr{border:0;border-top:1px solid #ffffff36;margin:20px 0}@media print{#af-updates,#af-history{display:none!important}}</style>';
  const content=current.html.replace('</head>',styles+'</head>');
  document.open();
  window.forgeControls=controls;
  document.write(content.replace('</body>','\x3cscript>window.forgeControls()<\/script></body>'));
  document.close();
}
start();
})();
