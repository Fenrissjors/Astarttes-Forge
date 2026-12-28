const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const script=fs.readFileSync('src/features/desktop.js','utf8');
vm.runInNewContext(script,{window:{}});
const tick=()=>new Promise(resolve=>setImmediate(resolve));
async function exercise(status){
  const calls=[],button={addEventListener(_,fn){this.click=fn}},label={};
  const panel={querySelector:s=>s==='button'?button:label};
  const document={createElement:()=>panel,querySelector:()=>({before(){}})};
  const api={event:{async listen(event){assert.equal(event,'roster-ready')}},
    core:{async invoke(command,params){
      if(command==='take_roster')return {data:btoa('abc'),name:'Test.rosz'};
      assert.equal(command,'beta_update');
      calls.push(params.install);
      if(status==='offline')throw Error('offline');
      return status;
    }}};
  let file;
  vm.runInNewContext(script,{document,window:{__TAURI__:api},File,atob,handleNewRecruitImport:e=>file=e.target.files[0]});
  await tick();
  assert.equal(file.name,'Test.rosz');
  assert.equal(await file.text(),'abc');
  assert.deepEqual(calls,[false]);
  if(status==='4.3.1'){
    assert.equal(button.textContent,'Update and restart');
    await button.click();
    assert.deepEqual(calls,[false,true]);
  }else{
    assert.equal(button.textContent,'Check updates');
    assert.match(label.textContent,{offline:/Could not reach/,current:/Up to date/,unconfigured:/not configured/}[status]);
  }
}
(async()=>{for(const status of ['offline','current','unconfigured','4.3.1'])await exercise(status);
console.log('PASS desktop bridge with mocked Tauri, import and four update states')})();
