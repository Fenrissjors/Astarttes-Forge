const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const context=vm.createContext({});
context.window=context;
for(const [,file] of fs.readFileSync('index.html','utf8').matchAll(/<script src="(src\/libraries\/[^"]*rules-library.js)"/g)){
  vm.runInContext(fs.readFileSync(file,'utf8'),context,{filename:file});
}
const library=context.ASTARTES_RULES_LIBRARY;
const all=library.listDetachments();
assert.equal(all.length,72);
for(const [faction,n,e,s] of [['Adeptus Astartes',35,93,142],['Orks',15,38,40],['Tyranids',10,34,51],['Necrons',12,38,63]]){
 const group=all.filter(d=>d.faction===faction);
 assert.equal(group.length,n);
 assert.equal(group.flatMap(d=>d.enhancements).length,e);
 assert.equal(group.flatMap(d=>d.stratagems).length,s);
}
for(const d of all){
 assert.equal(library.lookupDetachment(d.name).id,d.id);
 assert(d.rules.length&&d.rules.every(x=>x.text));
 assert([1,2,3].includes(d.dp));
 for(const item of [...d.bindings,...d.enhancements])assert(item.points>0&&item.text&&item.id);
 assert.equal(new Set(d.stratagems.map(x=>library.normalise(x.name))).size,d.stratagems.length);
 for(const x of d.stratagems)assert(x.effect&&x.phase&&x.target&&Number.isInteger(x.cp));
}
assert.equal(library.lookupDetachment('Gladius Task Force').rules[0].name,'Codex Discipline');
assert.equal(library.lookupDetachment('Saga of the Great Wolf').enhancements.find(x=>x.name.includes('Mark')).points,15);
assert.equal(library.lookupDetachment('Anvil Siege Force').legacy,true);
assert.equal(library.lookupDetachment('Pantheon of Woe').bindings.length,4);
assert.equal(library.lookupDetachment('War Horde').enhancements.find(x=>x.name==='Follow Me Ladz').points,20);
assert.equal(library.lookupDetachment('Talons of the Norn Queen').enhancements.find(x=>x.name.includes('Synaptoprescience')).points,30);
console.log('PASS 4 factions, 72 detachments, 203 enhancements/upgrades, 4 bindings, 296 stratagems');
const trigger={},faction={add(){}},pick={options:[],add(x){this.options.push(x);if(this.options.length===1)this.value=x.value},replaceChildren(){this.options=[]}},search={},output={};
const dialog={setAttribute(){},querySelectorAll:()=>[faction,pick],querySelector:q=>q==='input'?search:output,showModal(){}};
Object.assign(context,{document:{getElementById:()=>trigger,createElement:()=>dialog,body:{append(){}}},Option:class{constructor(l,v){this.value=v}},escapeHtml:String,currentDetachment:()=>({name:'Saga of the Great Wolf'})});
vm.runInContext(fs.readFileSync('src/features/reference-browser.js','utf8'),context);
trigger.onclick();assert(output.innerHTML.includes('Master of Wolves'));let count=0;
for(let f of ['Adeptus Astartes','Orks','Tyranids','Necrons']){
 faction.value=f;faction.onchange();
 for(let x of pick.options){pick.value=x.value;pick.onchange();assert(output.innerHTML.includes(' DP'));count++}
}
assert.equal(count,72);search.value='Singularity Matrix';search.oninput();assert(output.innerHTML.includes('45 pts'));console.log('PASS browse 72 + search');

assert.equal(library.armyRulesByFaction.orks.length,1);
assert.equal(library.armyRulesByFaction.tyranids.length,2);
assert.equal(library.checkRoster([{name:'Darkflight Pursuit'},{name:'Ironstorm Spearhead'}],2001,{pointsLimit:2000}).length,2);
assert.equal(library.checkRoster([{name:'Darkflight Pursuit'}],2000,{pointsLimit:2000}).length,0);
assert.match(library.lookupDetachment('Wreckas').stratagems.find(x=>x.name==='Grab It!').effect,/embarkation/);
assert.equal(library.lookupDetachment('Crusher Stampede').stratagems.find(x=>x.name==='Subdermal Cysts').cp,2);
assert.match(library.lookupDetachment("Medusa's Wrath").stratagems.find(x=>x.name==='Methodical Brutality').effect,/Vehicles/);
search.value='Stealth';search.oninput();assert.match(output.innerHTML,/does not remove cover/);
console.log('PASS December balance checks');
for(const name of ['Darkflight Pursuit','Ironstorm Spearhead'])assert(library.lookupDetachment(name).tags.includes('Ironstorm'));
// A late archived Ork script used to overwrite the active catalogue after boot.
vm.runInContext(fs.readFileSync('src/libraries/factions/orks-rules-library.js','utf8'),context);
assert.equal(context.ASTARTES_RULES_LIBRARY,library);
const speed=library.detachments['kult-of-speed'];
const selected=[{name:speed.name,selectedEnhancements:[{name:'Smoky Gubbinz',points:10}]}];
for(const value of [undefined,null,{}]){
  const original=speed.bindings;
  try{speed.bindings=value;assert.equal(library.checkRoster(selected,3000).length,0)}
  finally{speed.bindings=original}
}
assert.equal(library.checkRoster([{...selected[0],selectedEnhancements:[{name:'Smoky Gubbinz',points:11}]}],3000).length,1);
console.log('PASS late Ork registry and optional bindings');
