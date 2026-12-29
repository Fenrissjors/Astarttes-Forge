// Exercise the complete preview and print lifecycle with deterministic DOM dimensions.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
class Node {
  constructor(cls=''){
    this.className=cls;this.style={setProperty(k,v){this[k]=v}};this.dataset={};
    this.children=[];this.innerHTML='';this.clientWidth=this.offsetWidth=794;this.clientHeight=this.offsetHeight=1122;
    this.classList={contains:c=>this.className.split(' ').includes(c),add:c=>this.className+=' '+c,remove:c=>this.className=this.className.replace(c,'')};
  }
  get scrollWidth(){return this.clientWidth}
  get scrollHeight(){return this.className==='bk-body'?this.children.length*360:this.clientHeight}
  get firstElementChild(){return this.children[0]}
  append(...nodes){for(const node of nodes){node.remove();node.parent=this;this.children.push(node)}}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this);this.parent=null}
  replaceChildren(...nodes){this.children=[];this.append(...nodes)}
  cloneNode(){const c=new Node(this.className);c.innerHTML=this.innerHTML;c.append(...this.children.map(n=>n.cloneNode()));return c}
  querySelector(){return null}
  querySelectorAll(){return []}
}
const ids={},body=new Node(),units=Array.from({length:7},(_,i)=>({id:i+1,name:'Unit '+i,points:100,structure:{id:i+1},sourceSelectionId:i+1}));
units[0].structure.embarkedIn=[7];
const roster=units.map(u=>({unitId:u.id,id:'entry-'+u.id}));
const settings={frame:false,layout:'a4-single'};
const sections=['cover','contents','overview','datasheets','core-stratagems'];
let printed,after;
const context={document:{body,createElement:()=>new Node(),getElementById:id=>ids[id]??=new Node()},Option:Node,
  ResizeObserver:class{observe(){}},requestAnimationFrame:cb=>cb(),state:{roster,importedMeta:{name:'Campaign'}},
  escapeHtml:String,allEnhancements:()=>[],allDetachments:()=>[],rosterPoints:()=>700,unitById:id=>units[id-1],
  rosterArmyRules:()=>[],coreStratagems:[],smartTheme:()=>({}),forgeFrameFor:()=>null,totalDetachmentPoints:()=>0,
  detachmentDisplayName:()=>'',printableEntries:()=>roster,selectedPackSections:()=>sections,cleanPrintSettings:()=>settings,
  printPhysicalFormat:()=>settings.layout==='a4-single'?'a4Portrait':'a5Landscape',saveCleanPrintSettings(){},syncCleanPrintControls(){},
  window:{print:()=>{printed=body.children.at(-1).children.slice();after()},addEventListener:(k,cb)=>{after=cb}}};
vm.createContext(context);
for(const name of ['print-layout','army-book'])vm.runInContext(fs.readFileSync('src/features/'+name+'.js','utf8'),context);
context.forgePrintPages=e=>[new Node(e.id)];context.forgeMeasureStage=run=>run(new Node());
const book=vm.runInContext('ForgeBook',context);
ids['print-center']=new Node('active-view');
(async()=>{
 assert.equal(book.inventory(roster).rows[0][0].carrier,'Unit 6');
 await book.refresh();
 assert.match(ids.bkReport.textContent,/Layout checked/);
 assert.equal(ids.bkJump.children.length,12);
 ids.bkNext.onclick();
 const toc=()=>ids.packPreview.firstElementChild.children[1].innerHTML;
 assert(toc().includes('Datasheets<b>6'));
 ids.bkNext.onclick();ids.bkInclude.onchange({target:{checked:false}});ids.bkPrev.onclick();
 assert(toc().includes('Datasheets<b>5'));
 book.print();assert.equal(printed.length,11);assert.equal(body.children.length,0);
 ids.bkReset.onclick();settings.layout='a4-two-a5';await book.refresh();
 book.print();assert.equal(printed.length,9);assert.equal(printed.at(-1).children.length,1);
 assert.equal(printed.at(-2).children.length,2);
 sections.length=0;await book.refresh();assert(ids.generateArmyPack.disabled);
 console.log('PASS synthetic book preview, explicit transport, pagination, exclusions, contents, print cleanup, A4 and paired A5');
})().catch(err=>{console.error(err);process.exitCode=1});
