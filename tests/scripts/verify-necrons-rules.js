// Run from the repository root with Node.js. Check composition and independent counts.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const context=vm.createContext({});
context.window=context;
for(const [,file] of fs.readFileSync('index.html','utf8').matchAll(/<script src="(src\/libraries\/[^"]*rules-library.js)"/g)){
  vm.runInContext(fs.readFileSync(file,'utf8'),context,{filename:file});
}
const library=context.ASTARTES_RULES_LIBRARY;
const necrons=context.ASTARTES_NECRONS_RULES_LIBRARY;
assert.equal(necrons.list().length,12);
assert.equal(library.armyRulesByFaction.necrons.length,1);
assert.equal(library.factionNotes.necrons[0].name,'Strategic Commander');
assert.match(library.armyRulesByFaction.necrons[0].text,/before end-of-phase scoring/);
const groups=[
  [3,['Awakened Dynasty','Starshatter Arsenal']],
  [2,['Annihilation Legion','Canoptek Court','Obeisance Phalanx','Hypercrypt Legion',
      'Cryptek Conclave','Cursed Legion','Pantheon of Woe']],
  [1,['Hand of the Dynasty','Skyshroud Spearhead','The Phaeron’s Armoury']]
];
const names=new Set();
for(const [dp,group] of groups) for(const name of group){
  const d=library.lookupDetachment(name);
  assert.equal(d.dp,dp);
  assert.equal(d.faction,'Necrons');
  assert.equal(d.rules.length,1);
  assert.ok(d.rules[0].text);
  assert.equal(d.stratagems.length,dp===1?3:6);
  assert.equal(d.bindings.length,name==='Pantheon of Woe'?4:0);
  assert.equal(d.enhancements.length,name==='Pantheon of Woe'?0:dp===1?2:4);
  for(const item of [...d.bindings,...d.enhancements]){
    assert.ok(item.id && item.points>0 && item.text);
  }
  for(const card of d.stratagems){
    assert.ok(card.name && card.phase && card.target && card.effect && [1,2].includes(card.cp));
    names.add(card.name);
  }
  d.rules.length=0;
  assert.equal(library.lookupDetachment(d.id).rules.length,1);
}
assert.equal(names.size,63);
for(const name of ['Gladius Task Force','War Horde','Invasion Fleet']) assert.ok(library.lookupDetachment(name),name);
assert.equal(necrons.lookup('Invasion Fleet'),null);
console.log('PASS: 12 Necrons detachments, 38 enhancements/upgrades, 4 bindings and 63 stratagems');
