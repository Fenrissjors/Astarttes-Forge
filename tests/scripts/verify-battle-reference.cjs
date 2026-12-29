const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const storage=new Map();
function launch(){
  const nodes=Object.fromEntries([...fs.readFileSync('index.html','utf8').matchAll(/id="(battle|br\w+)"/g)].map(m=>[m[1],{}]));
  const root=nodes.battle;
  root.classList={contains:()=>true};
  root.addEventListener=(type,fn)=>root[type]=fn;
  const context={document:{getElementById:id=>nodes[id]},window:{confirm:()=>true},escapeHtml:v=>v,storageSet:(k,v)=>storage.set(k,v),
    storageJson:(k,v)=>storage.has(k)?JSON.parse(storage.get(k)):v,state:{roster:[],importedMeta:{name:'A',importedAt:'1'}},
    allDetachments:()=>[],rosterArmyRules:()=>[],coreStratagems:[{name:'Reaction',cp:1,phase:'Opponent Movement phase',target:'friendly unit'}],
    structuredStratagem:s=>s,stratagemFields:s=>s,stratagemPhaseMatches:(s,p)=>s.phase.includes(p+' phase')};
  vm.createContext(context);
  const api=vm.runInContext(fs.readFileSync('src/features/battle-reference.js','utf8')+'\nBattleReference',context);
  api.open();
  const click=(br,val)=>root.click({target:{closest:()=>({dataset:{br,val},isConnected:true})}});
  return {api,nodes,click,context};
}
let {click,nodes,context}=launch();
assert.match(nodes.brCards.innerHTML,/Reaction/);
click('turn','own');assert.doesNotMatch(nodes.brCards.innerHTML,/Reaction/);
click('turn','opp');click('phase','movement');click('pin','0');click('cp','1');click('round','1');
nodes.brSearch.oninput({target:{value:'no match'}});assert.doesNotMatch(nodes.brCards.innerHTML,/Reaction/);
const restored=launch();
assert.equal(restored.nodes.brRound.textContent,2);assert.equal(restored.nodes.brCP.textContent,1);
restored.click('group','pins');assert.match(restored.nodes.brCards.innerHTML,/Reaction/);
restored.context.window.confirm=()=>false;restored.click('reset');assert.equal(restored.nodes.brCP.textContent,1);
restored.context.window.confirm=()=>true;restored.click('reset');assert.equal(restored.nodes.brCP.textContent,0);
restored.click('group','pins');assert.match(restored.nodes.brCards.innerHTML,/Reaction/);
restored.context.state.importedMeta.importedAt='2';restored.api.open();restored.click('group','pins');
assert.doesNotMatch(restored.nodes.brCards.innerHTML,/Reaction/);
console.log('PASS simulated battle controls, saved cards, restore, reset, cancellation and import isolation');
