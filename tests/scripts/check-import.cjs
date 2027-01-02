// Invoked by check-import.py. Adapter for the selectors used by the importer.
const fs=require('fs'),vm=require('vm'), path=require('path'),assert=require('assert');
class Element{
 constructor([localName,attr,txt,kids],parentElement=null){Object.assign(this,{localName,attr,parentElement});this.children=kids.map(k=>new Element(k,this));this.textContent=txt+this.children.map(c=>c.textContent).join('')}
 contains(n){return n===this||this.children.some(c=>c.contains(n))}
 getAttribute(n){return this.attr[n]??null}
 querySelector(s){return this.querySelectorAll(s)[0]||null}
 querySelectorAll(s){return s.split(',').flatMap(part=>{let [first,...rest]=part.trim().split(/\s*>\s*/);let found=first===':scope'?[this]:this.children.flatMap(c=>[...(first==='*'||c.localName===first?[c]:[]),...c.querySelectorAll(first)]);for(let n of rest)found=found.flatMap(x=>x.children.filter(c=>c.localName===n));return found})}
}
const elements={};const cx={localStorage:{getItem(){return null},setItem(){},removeItem(){}},console,Blob,Response,DecompressionStream,TextDecoder,crypto,document:{getElementById(){return null},querySelectorAll(){return []},addEventListener(){},querySelector(id){return elements[id]??={value:id==="#phaseFilter"?"all":""}}},addEventListener(){},DOMParser:class{parseFromString(xml){assert.equal(xml,fs.readFileSync(file+'.xml','utf8'));return new Element(['doc',{},'',[JSON.parse(fs.readFileSync(file+'.json'))]])}}};cx.window=cx;vm.createContext(cx);
let file;
let wd='./';
for(let [,p] of fs.readFileSync(wd+'index.html','utf8').matchAll(/<script src="([^"]+)"/g)){
 let code=fs.readFileSync(wd+p,'utf8');code=code.replace(/^  init\(\);/m,'');if(p.includes("orks-phase2"))code=code.replace(/  if\(typeof syncCleanPrintControls===.function.\) syncCleanPrintControls\(\);/g,"");vm.runInContext(code,cx,{filename:p});if(p.includes('stratagem-phase-presentation'))break
}
(async()=>{for(const [i,f] of JSON.parse(fs.readFileSync(process.argv[2]+'/files.json')).entries()){
file=process.argv[2]+'/test'+i;let b=fs.readFileSync(f);
let r=await cx.parseRosterFile({name:f,arrayBuffer:()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)});
cx.r=r;vm.runInContext('state.importedRules=r.rules;state.importedUnits=r.units;state.importedMeta=r;state.roster=r.entries;renderReference()',cx);
assert.equal(vm.runInContext('rosterPoints()',cx),r.points);
assert.equal(r.points,r.sourcePoints,f);
if(process.argv[4]==='datasheets'){
 const expected=JSON.parse(fs.readFileSync(file+'.expected'));
 const book=vm.runInContext('ForgeBook',cx),entries=vm.runInContext('printableEntries()',cx);
 const data=book.inventory(entries);
 assert.equal(data.total,expected.points);
 assert.equal(data.rows.flat().length,expected.units);
 assert.equal(data.rows.flat().filter(x=>x.role).length,expected.links.length);
 assert.equal(data.rows.flat().filter(x=>x.warlord).length,expected.warlords);
 assert.equal(data.upgrades.length,expected.upgrades);
 assert(data.terms.length>0);
 const refs=book.references(data);
 assert.equal(refs['core-stratagems'].length,vm.runInContext('coreStratagems.length',cx));
 assert.equal(refs['detachment-stratagems'].length,r.detachmentsData.reduce((n,d)=>n+d.stratagems.length,0));
 if(r.catalogue.includes('Necrons')){
   const hosts=name=>r.units.filter(u=>cx.canLeaderJoin(r.units.find(x=>x.name===name),u)).map(u=>u.name);
   for(const name of ['Imotekh the Stormlord','Trazyn the Infinite'])assert.deepEqual(hosts(name),['Immortals','Necron Warriors','Necron Warriors']);
   assert.deepEqual(hosts('Lokhust Lord'),['Lokhust Destroyers','Lokhust Heavy Destroyers','Lokhust Heavy Destroyers']);
   assert.deepEqual(hosts('Skorpekh Lord'),[]);
   assert.equal(refs['detachment-stratagems'].length,9);
   assert.deepEqual(r.detachmentsData.map(d=>d.name),['Pantheon of Woe','Skyshroud Spearhead']);
   const library=cx.ASTARTES_RULES_LIBRARY;
   const models=Object.values(library.detachments).filter(d=>d.faction==='Necrons'&&!d.legacy);
   const index=cx.selectedUpgradeIndex(models);
   assert.equal(index.size,42);
   // Probe every card without equipping it on the real roster. No Enhancements cost counter.
   const graph=structuredClone(r.importGraph.sourceGraph);
   const owner=graph.selections.find(s=>s.id===r.units[0].sourceSelectionId);
   for(const [i,ref] of [...index.values()].entries()){
     const id='probe-'+i;
     owner.childIds.push(id);
     graph.selections.push({id,topId:owner.id,parentId:owner.id,childIds:[],path:[owner.name,ref.name],type:'upgrade',name:ref.name,costs:[]});
     graph.costs.push({ownerSelectionId:id,name:'pts',value:i+1});
   }
   const test=cx.normalizeArmyFromSourceGraph(graph,'test',index);
   const chosen=test.units[0].selectedEnhancements;
   assert.equal(chosen.length,42);
   assert.equal(chosen.filter(x=>x.kind==='binding').length,4);
   assert.equal(test.units[0].points,r.units[0].points+903);
   assert.equal(test.units[1].selectedEnhancements.length,0);
   assert.equal(cx.normalizeArmyFromSourceGraph(graph,'test',cx.selectedUpgradeIndex([{name:'Pantheon of Woe'}])).units[0].selectedEnhancements.length,4);
   assert.equal(cx.normalizeArmyFromSourceGraph(graph,'test',new Map()).units[0].selectedEnhancements.length,0);
   assert.equal(r.units[0].selectedEnhancements.length,0);
 }
 const sheets=['cover','contents','overview','datasheets','datasheets','keywords'].map((key,id)=>({key,id}));
 const numbered=book.number(sheets,new Set([2,3]));
 assert.equal(numbered.total,4);assert(!numbered.sections.has('overview'));assert.equal(numbered.sections.get('datasheets'),3);
 assert.equal(numbered.sections.get('keywords'),4);
 assert.equal(book.inventory(entries.slice().reverse()).rows[0][0].name,data.rows.at(-1)[0].name);
 console.log('BOOK',r.catalogue,data.total,data.terms.length,data.upgrades.length);
 assert.equal(r.points,expected.points);
 assert.equal(r.units.length,expected.units);
 assert.equal(r.units.flatMap(x=>x.modelProfiles).length,expected.models);
 assert.equal(r.units.flatMap(x=>x.weapons).length,expected.weapons);
 assert.equal(r.restoredLeaders+r.restoredSupports,expected.links.length);
 for(const [from,role,to] of expected.links){
   const entry=id=>r.entries[r.units.findIndex(u=>u.sourceSelectionId===id)];
   assert.equal(entry(to)[role==='Supporting'?'supportId':'leaderId'],entry(from).id);
 }
 assert.equal(cx.invalidAttachmentEntries().length,0);
 const votann=expected.votann;
 const cult=expected.cult;
 const tau=!!expected.detachments&&!votann&&!cult;
 if(cult){
   assert(r.catalogue.includes('Genestealer Cults'));
   assert.deepEqual(r.detachmentsData.map(d=>d.name),expected.detachments);
   assert.deepEqual(r.units.map(u=>u.points),expected.unitcosts);
   assert.equal(r.sourceInspection.warnings.length,0);
   const rules=refs['army-rules'].map(r=>r.body).join(' ');
   assert(!rules.includes('|---')&&!rules.includes('---Aberrants'));
   for(const size of ['Incursion: 6','Strike Force: 10','Onslaught: 14'])assert(rules.includes(size),size);
   if(i===0||i===2)assert(rules.includes('Strike Force: 1000 pts'));
   for(const det of r.detachmentsData){
     for(const card of det.stratagems)assert(['any','shooting','movement','fight','charge'].some(phase=>cx.stratagemPhaseMatches(card,phase)),card.name);
   }
   if(i===9){
     assert(r.entries.some(x=>x.leaderId&&x.supportId));
     for(const name of ['Clamavus','Locus','Biophagus']){
       const support=r.units.find(u=>u.name===name);
       assert.equal(support.canSupport.length,name==='Biophagus'?9:6,name);
     }
     for(const e of r.units.flatMap(u=>u.selectedEnhancements))assert(!rules.includes(e.name));
   }
   assert.equal(refs['army-rules'][0].title,'Cult Ambush');
   const models=cx.ASTARTES_RULES_LIBRARY.listDetachments().filter(d=>d.faction==='Genestealer Cults');
   assert.equal(models.length,9);
   assert.equal(models.flatMap(d=>d.enhancements).length,30);
   assert.equal(refs['detachment-stratagems'].length,[6,6,6,3,6,6,3,6,3,9][i]);
   assert.equal(refs['army-rules'].length,[3,2,3,2,2,2,2,2,2,3][i]);
   if(i===9)assert.deepEqual(r.units.flatMap(u=>u.selectedEnhancements.map(e=>[u.name,e.name,e.points])),[['Locus','Cartographic Data-leech',10],['Patriarch','Assault Commando',15],['Primus','Inspired to Greatness',15]]);
 }
 if(votann){
   assert(r.catalogue.includes('Leagues of Votann'));
   assert.deepEqual(r.detachmentsData.map(d=>d.name),expected.detachments);
   assert.deepEqual(r.units.map(u=>u.points),expected.unitcosts);
   assert.equal(r.sourceInspection.warnings.length,0);
   assert.equal(refs['army-rules'][0].title,'Prioritised Efficiency');
   assert(!JSON.stringify(refs['army-rules']).includes('Quake Supervisor'));
   for(const det of r.detachmentsData){
     for(const card of det.stratagems)assert(['any','shooting','movement','fight','charge'].some(phase=>cx.stratagemPhaseMatches(card,phase)),card.name);
   }
   if(i===10){
     const kahl=r.units.find(u=>u.name==='Kâhl');
     assert.deepEqual(r.units.filter(u=>cx.canLeaderJoin(kahl,u)).map(u=>u.name),['Hearthkyn Warriors','Hearthkyn Warriors','Einhyr Hearthguard','Einhyr Hearthguard','Einhyr Hearthguard']);
   }
   const lib=cx.ASTARTES_RULES_LIBRARY;
   const models=lib.listDetachments().filter(d=>d.faction==='Leagues of Votann');
   assert.equal(models.length,10);
   assert.equal(lib.lookupDetachment('Delve Assault Shift').name,'Dêlve Assault Shift');
   assert.equal(lib.lookupDetachment('Needgaard Oathband').name,'Needgaârd Oathband');
   assert.equal(models.flatMap(d=>d.enhancements).length,34);
   assert.equal(refs['detachment-stratagems'].length,[3,6,6,6,3,6,6,6,6,3,9][i]);
   assert.equal(refs['army-rules'].length,1+expected.detachments.length);
   if(i===10)assert.deepEqual(r.units.flatMap(u=>u.selectedEnhancements.map(e=>[u.name,e.name,e.points])),[['Einhyr Champion','Quake Supervisor',20]]);
 }
 if(tau){
   assert(r.catalogue.includes("T'au Empire"));
   assert.deepEqual(r.detachmentsData.map(d=>d.name),expected.detachments);
   assert.deepEqual(r.units.map(u=>u.points),expected.unitcosts);
   assert.equal(r.sourceInspection.warnings.length,0);
   const models=cx.ASTARTES_RULES_LIBRARY.listDetachments().filter(d=>d.faction==="T'au Empire");
   assert.equal(models.length,7);
   assert.equal(cx.selectedUpgradeIndex(models).size,23);
   const army=refs['army-rules'];
   assert.equal(army.length,[2,4,2,2,3,2,2,5][i]);
   assert.equal(army[0].title.toLowerCase(),'for the greater good');
   if(i===4)assert.deepEqual(r.detachmentsData[0].rules.map(r=>r.name),["Hunter's Instincts",'Skirmish Fighters']);
   if(i===7)assert.deepEqual(r.units.flatMap(u=>u.selectedEnhancements.map(e=>[u.name,e.name,e.points])),[['Cadre Fireblade','Admired Leader',20],['Kroot Lone-spear','Solid-image Projection Unit',20]]);
   assert.equal(refs['detachment-stratagems'].length,[3,3,1,6,6,6,6,9][i]);
 }
 const frame=tau||votann||cult?null:['black-templars','blood-angels','dark-angels','imperial-fists',null,'orks','space-wolves','tyranids','ultramarines'][i];
 for(const entry of r.entries)assert.strictEqual(cx.forgeFrameFor(entry,r.units[r.entries.indexOf(entry)])?.key??null,frame,r.catalogue);
 assert(!('enhancements' in refs));
 assert(!elements['#referenceRules'].innerHTML.includes('enhancement-rule'));
 const emblem=cx.forgeLocalEmblem(r.entries[0],r.units[0]);
 if(tau||votann||cult)assert.equal(emblem,"");else assert(emblem.includes('data:image/svg+xml')&&emblem.includes('alt="'+(frame||'necrons').replace(/-/g,' ')+'"'));
 const parts=[];
 for(const entry of r.entries){
   if(r.entries.some(x=>x.leaderId===entry.id||x.supportId===entry.id))continue;
   const lookup=id=>r.units[r.entries.findIndex(x=>x.id===id)];
   const unit=lookup(entry.id),leader=lookup(entry.leaderId),support=lookup(entry.supportId);
   const html=cx.unifiedDatasheetBody({entry,unit,leader,support,unitWeapons:cx.getEntryWeapons(entry,unit),leaderWeapons:cx.getEntryWeapons({},leader),supportWeapons:cx.getEntryWeapons({},support)});
   parts.push(html);
   for(const member of [unit,leader,support].filter(Boolean)){
     for(const e of member.selectedEnhancements)assert(html.includes(cx.escapeHtml(member.name)+' · '+e.points+' pts'),e.name);
     for(const weapon of member.weapons){
       assert(html.includes(cx.escapeHtml(weapon.name)),weapon.name);
       const normalize=x=>x.toLowerCase().replace(/[\s-]/g,'');
       const source=weapon.keywordSource.profile.split(',').map(x=>x.trim()).filter(x=>x && x!=='—' && x!=='-');
       assert.deepEqual(Array.from(weapon.keywords,normalize),source.map(normalize),weapon.name);
     }
   }
 }
 const html=parts.join('');
 assert.equal(parts.length,expected.units-expected.links.length);
 assert.equal((html.match(/class="profile-upgrade"/g)||[]).length,expected.upgrades);
 if(r.points===2430){
   assert.equal((html.match(/Howlmaw/g)||[]).length,1);
   assert(!/Grimnar.s Mark|Chariots of the Storm/.test(html));
   const how=html.split('Enhancement · Howlmaw')[1].split('</ul>')[0];
   for(const name of ['RESTRICTION','LIMITS','WHEN','TARGET','EFFECT'])assert(how.includes('>'+name+'</span>'),name);
   assert(how.includes("−1")&&how.includes("6&quot;")&&how.includes("optional"));
   assert(!html.includes('BS/WS')&&html.includes('<th>WS</th>')&&html.includes('<th>BS</th>'));
 }
 if(r.points===2915)for(const model of ['Ravenwing Apothecary','Ravenwing Champion','Ravenwing Ancient'])assert(html.includes(model));
 if(r.points===3000){
   const trakks=r.units.find(u=>u.name==='Wartrakks');
   assert(trakks.modelProfiles.length && trakks.weapons.length===3);
   assert(!html.includes('Wartrakks · No statline'));
 }
 if(process.env.AF_LAYOUT_CASES)fs.writeFileSync(path.join(process.env.AF_LAYOUT_CASES,'roster'+i+'.json'),JSON.stringify(parts));
 assert(!html.includes('**'),'unparsed emphasis');
 console.log('CARDS',parts.length,expected);
}
if(r.name==='Orks - stress test' && r.sourcePoints===3000){
 assert.equal(r.units.length,26);
 assert.equal(r.restoredLeaders,2);
 assert.equal(r.restoredSupports,2);
 assert.equal(r.sourceInspection.warnings.some(w=>w.includes('Wartrakks has no statline')),!r.units.find(u=>u.name==='Wartrakks').modelProfiles.length);
 assert.equal(vm.runInContext('unattachedSupportEntries()',cx).length,0);
 assert.equal(cx.invalidAttachmentEntries().length,0);
 for(const [role,name,host] of [['supportId','Bigboss','Boyz'],['supportId','Painboss','Squighog Boyz'],['leaderId','Beastboss','Beast Snagga Boyz'],['leaderId','Deffkilla Wartrike','Warbikers']]){
   const entry=n=>r.entries[r.units.findIndex(u=>u.name===n)];
   assert.equal(entry(host)[role],entry(name).id);
 }
 assert.equal(r.detachmentsData.length,3);
 assert.equal(r.detachmentsData.find(d=>d.name==='Kult of Speed').selectedEnhancements[0].name,'Smoky Gubbinz');
 for(const roll of ['1-2','3-4','5-6'])assert(elements['#referenceRules'].innerHTML.includes(roll+':'));
}else if(f.includes('af-synthetic-')){
 const faction=r.catalogue.split(' - ').pop().toLowerCase();
 const library=cx.ASTARTES_RULES_LIBRARY;
 const ref=library.lookupDetachment(r.detachment);
 assert.equal(ref.faction.toLowerCase(),faction);
 assert.equal(r.detachmentData.stratagems.length,ref.stratagems.length);
 assert.equal(r.rules.filter(x=>x.kind==='army').length,library.armyRulesByFaction[faction].length);
 for(const note of library.factionNotes[faction])assert(!elements['#armyRules'].innerHTML.includes(note.name));
 for(const item of ref.stratagems)assert(elements['#stratagemList'].innerHTML.includes(cx.escapeHtml(item.name)),item.name);
 if(r.detachment==='Crusher Stampede'){
   const merged=cx.mergeStratagemReferences([{name:'Massive Impact'}],ref.stratagems);
   assert(!merged.some(x=>x.name==='Massive Impact'));
 }
 if(r.detachment==='Wreckas'){
   const merged=cx.mergeStratagemReferences([{name:'Grab It!',text:'Move'}],ref.stratagems);
   assert(merged.find(x=>x.name==='Grab It!').effect.includes('embarkation'));
 }
}else if(i>=Number(process.argv[3])){
const modern=i===Number(process.argv[3]);
const info=r.sourceInspection;
assert.equal(info.meta.pointsLimit,3000);
assert.equal(info.meta.forceDisposition,'Take and Hold');
assert.equal(info.meta.forceName,modern?'Matched Play':'Army Roster');
assert(!info.unknownCharacteristics.includes('Base'));
assert.equal(info.warnings.some(w=>w.includes('Older than')), !modern);
assert.equal(r.units.some(u=>cx.modelStatsBlocks(u).includes('Base 40mm')),modern);
assert(cx.isCoreStratagemName('Explosives')&&cx.isCoreStratagemName('Crushing Impact'));
assert.equal(cx.scopedRosterRules('necrons',[{kind:'army',name:'Strategic Commander'}]).length,0);
const previous='At the end of your Command phase';
const revised=cx.applyBalanceNotes([{kind:'army',name:'Reanimation Protocols',text:previous}],'necrons')[0];
assert.equal(revised.originalText,previous);assert(revised.text.includes('before end-of-phase scoring'));
console.log('Inspector',info.meta.gameSystemRevision,info.warnings);
assert.equal(r.points,modern?2430:2240);assert.equal(r.restoredLeaders,modern?5:0);
assert.equal(r.units.length,17);assert.equal(r.detachmentData.selectedEnhancements.length,2);
assert.equal(r.units.find(u=>u.name==='Redemptor Dreadnought').points,modern?190:205);
const upgradeCards=r.units.map(u=>cx.selectedUpgradePanels(u)).filter(Boolean);
assert.equal(upgradeCards.length,2);
assert(upgradeCards.some(card=>card.includes(modern?"20 pts":"25 pts")));
for(const [j,k] of [[11,0],[12,2],[10,3],[7,4],[6,5]])assert.equal(r.entries[j].leaderId,modern?r.entries[k].id:'');
assert.equal(cx.invalidAttachmentEntries().length,0);
const army=elements['#armyRules'].innerHTML;
assert(army.includes(modern?'Combat Doctrines':'Oath of Moment'),army.slice(0,180));
assert(!/Transhuman Strategist|Librarius|Space Marine Chapters|Curse of the Wulfen/.test(army));
if(modern){
  assert.equal((army.match(/<article/g)||[]).length,1);
  assert.equal((army.match(/<ul>/g)||[]).length,3);
  assert.equal((army.match(/<li>/g)||[]).length,10);
  assert(army.includes('<strong>Limits:</strong>')&&army.includes('<strong>Tactical Doctrine:</strong>'));
  assert(army.includes('[ASSAULT]')&&!army.includes('<li>- '));
  assert(!cx.formatArmyRuleText('- **Test:** <svg>').includes('<svg>'));
  vm.runInContext("state.importedRules=[...r.rules,{kind:'army',name:'Transhuman Strategist',text:'extra',factionReference:true,referenceSource:'New Recruit'}];refreshSavedReferences();renderReference()",cx);
  assert.equal(elements['#armyRules'].innerHTML,army);

  for(const mode of ['incoming','outgoing','mismatch']){
    file=process.argv[2]+'/'+mode;
    const variant=cx.parseRosterXml(fs.readFileSync(file+'.xml','utf8'));
    assert.equal(variant.restoredLeaders,5);
    assert.equal(variant.points,2430);
    assert.equal(variant.importWarnings.length,mode==='mismatch'?1:0);
  }
}
}
console.log('PASS',f)
}})()
