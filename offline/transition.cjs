// Run with the extracted 4.3.1 host script as argv[2]. Mock browser APIs only.
const vm=require('vm'),fs=require('fs'),assert=require('assert/strict'),zlib=require('zlib');
const source=fs.readFileSync(process.argv[2],'utf8'), stored=new Map(),storage=new Map([['fenrisRoster','roster']]);
const tick=()=>new Promise(r=>setTimeout(r,150));
const req=result=>{let q={result};queueMicrotask(()=>q.onsuccess());return q};
const db={transaction(){let t={objectStore(){return {get:k=>req(stored.get(k)),put(v,k){stored.set(k,v)}}}};setTimeout(()=>t.oncomplete?.(),1);return t}};
function el(){const els={};return {style:{setProperty(k,v){this[k]=v}},setAttribute(){},removeAttribute(){},after(){},append(){},replaceChildren(){},querySelector:k=>els[k]??=el(),firstChild:{},lastChild:{}}}
let online=true, manifest=require('./latest.json'),data=fs.readFileSync(__dirname+'/forge-4.10.3.bin'),reloads=0;
async function open(){
 const elements=[],doc={open(){},close(){},write(html){this.content=html},body:el(),head:el(),querySelector:q=>q==='.version-tag'?{textContent:doc.content.match(/class="version-tag">([^<]+)/)[1]}:({before(){}}),createElement:()=>{const x=el();elements.push(x);return x}};
 let cx={document:doc,crypto,Response,Blob,AbortSignal,DecompressionStream,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},location:{reload(){reloads++}},confirm:()=>true,indexedDB:{open:()=>req(db)},fetch:async url=>{if(!online)throw Error();return url.endsWith('.json')?Response.json(manifest):new Response(data)}};
 cx.window=cx;
 vm.runInNewContext(source,cx);await tick();
 assert(doc.content.includes('<script>window.forgeControls()</script>'));
 const runtime=doc.content.match(/<script data-forge-update>([\s\S]*?)<\/script>/);
 if(runtime)vm.runInNewContext(runtime[1],cx);
 await cx.forgeControls();await tick();
 return elements;
}
(async()=>{
const previous=fs.readFileSync(__dirname+'/forge-4.10.2.bin');
stored.set('4.10.2',{data:previous,meta:{version:'4.10.2',channel:'offline-beta',history:manifest.history.slice(1),sha256:require('crypto').createHash('sha256').update(previous).digest('hex')}});
stored.set('state',{active:'4.10.2',previous:'4.3.1'});
let [shell,dialog]=await open();
assert(shell.firstChild.textContent.includes('4.10.3'));
await dialog.querySelector('#af-install').onclick();assert.equal(reloads,1);
let stamp,bar;
[shell,dialog,stamp,bar]=await open();
assert.equal(shell.firstChild.textContent,'Up to date');
assert.equal(shell.style['--indicator'],'#65d691');
assert(storage.get('afLastSuccessfulCheck'));
online=false;
[shell,dialog,stamp]=await open();
assert.equal(shell.firstChild.textContent,'Offline');
assert(stamp.textContent.includes('Last successful check'));
await dialog.querySelector('#af-back').onclick();
assert.equal(stored.get('state').active,'4.10.2');
[shell,dialog]=await open();
await dialog.querySelector('#af-back').onclick();
assert.equal(stored.get('state').active,'4.10.3');
online=true;
const html=zlib.gunzipSync(data).toString().replaceAll('4.10.3','4.10.4');
data=zlib.gzipSync(html);
manifest={...manifest,version:'4.10.4',size:data.length,history:[{version:'4.10.4',notes:'simulation'},...manifest.history],sha256:require('crypto').createHash('sha256').update(data).digest('hex')};
[shell,dialog,stamp,bar]=await open();
assert.equal(shell.firstChild.textContent,'v4.10.4 available');
const good=data;
data=data.subarray(5);
await dialog.querySelector('#af-install').onclick();
assert.equal(stored.get('state').active,'4.10.3');
assert.equal(shell.firstChild.textContent,'Update failed');
data=good;
await dialog.querySelector('#af-install').onclick();
assert.equal(bar.value,data.length);assert.equal(bar.max,data.length);
assert.equal(stored.get('state').active,'4.10.4');
assert.equal(storage.get('fenrisRoster'),'roster');
console.log('PASS 4.10.2 -> 4.10.3, status, timestamp, offline rollback/restore, truncated update rejected, progress on simulated subsequent upgrade');
})();
