// Exercise the shipped functions with synthetic dimensions. No browser required.
// Optional argument: AF_LAYOUT_CASES directory from check-datasheets.py.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const sandbox={};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync('src/features/print-layout.js','utf8'),sandbox);
const {forgePagePlan,forgeSheetGroups}=sandbox;
for(const half of [false,true]){
 for(let n=0;n<100;n++){
   const cards=Array.from({length:n},(_,i)=>i);
   const groups=forgeSheetGroups(cards,half);
   assert.equal(groups.length,Math.ceil(n/(half?2:1)));
   assert.deepEqual(Array.from(groups.flat()),cards);
 }
}
for(const capacity of [420,960]){
 for(let k=1;k<=70;k++){
   const items=Array.from({length:k},(_,i)=>({id:i,height:20+((i*71)%400)}));
   const cols=forgePagePlan(items,capacity,8,()=>[]);
   for(const col of cols)assert(col.reduce((sum,x)=>sum+x.height,8*(col.length-1))<=capacity);
   assert.deepEqual(Array.from(cols.flat()),items);
 }
}
const split=({height})=>[{height:height/2},{height:height/2}];
assert.equal(forgePagePlan([{height:2300}],400,5,split).flat().length,8);
assert.throws(()=>forgePagePlan([{height:650}],400,4,()=>[]));
console.log('PASS order, pairing, page limits, recursive split and error handling');
if(!process.argv[2])process.exit(0);
const {execFileSync}=require('node:child_process');
const reader=`
from pathlib import Path
import sys,json
from lxml import html
def node(n):
 return [n.tag,n.get("class",""),n.text or "",[node(x)for x in n]]
print(json.dumps([node(html.fragment_fromstring(markup,create_parent='div')) for file in sorted(Path(sys.argv[1]).glob('roster*.json')) for markup in json.loads(file.read_text())]))
`;
const cases=JSON.parse(execFileSync('python',['-c',reader,process.argv[2]],{maxBuffer:32e6}));
let content,header;
class Element{
 constructor([tag,names='',text='',children=[]]){
   this.tag=tag;this.className=names;this.ownText=text;this.children=[];this.dataset={};
   this.style={setProperty(k,v){this[k]=v},getPropertyValue(k){return this[k]}};
   this.append(...children.map(v=>new Element(v)));
 }
 get classList(){const s=this.className.split(' ').filter(Boolean);s.contains=x=>s.includes(x);s.add=x=>this.className+=' '+x;return s}
 get textContent(){return this.ownText+this.children.map(x=>x.textContent).join('')}
 set textContent(t){this.ownText=t}
 get innerText(){return this.textContent}
 set innerHTML(t){this.replaceChildren(...new Element(t==='body'?content:header).children)}
 prepend(node){node.parent=this;this.children.unshift(node)}
 append(...children){for(const x of children){x.remove();x.parent=this;this.children.push(x)}}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null}
 replaceChildren(...children){this.children=[];this.append(...children)}
 cloneNode(){const c=new Element([this.tag,this.className,this.ownText]);Object.assign(c.style,this.style);c.append(...this.children.map(x=>x.cloneNode()));return c}
 matches(q){return q==='[class]'?!!this.className:q[0]==='.'?this.classList.contains(q.slice(1)):q===this.tag}
 querySelectorAll(q){
   const parts=q.split(' > ');
   if(parts[0]===':scope')return this.children.filter(n=>n.matches(parts[1]));
   if(parts.length>1)return this.querySelectorAll(parts[0]).flatMap(n=>n.children.filter(x=>x.matches(parts[1])));
   return this.children.flatMap(n=>[...(n.matches(q)?[n]:[]),...n.querySelectorAll(q)]);
 }
 querySelector(q){return this.querySelectorAll(q)[0]}
 get clientWidth(){return 360}
 get scrollWidth(){return 360}
 get clientHeight(){return 500}
 get scrollHeight(){return 500}
 getBoundingClientRect(){
   let page=this;while(page.parent&&!page.matches('.af-page'))page=page.parent;
   const size=parseFloat(page.style['--af-size'])||10;
   let h=0;
   if(this.matches('.af-columns'))h=page.matches('.af-half')?445:958;
   else if(this.matches('.af-col'))h=this.children.reduce((sum,c)=>sum+c.getBoundingClientRect().height+6,-6);
   else if(this.matches('.af-panel'))h=22+size*1.6*(Math.ceil(this.textContent.length*size/460)+this.querySelectorAll('tr').length+this.querySelectorAll('.af-ability-list > li').length);
   return {height:h,right:360,bottom:1200};
 }
}
Object.assign(sandbox,{document:{createElement:t=>new Element([t])},unifiedDatasheetBody:()=>'body',getComputedStyle:()=>({rowGap:'6px'})});
header=['div','','',[
 ['div','af-head','',[['div','af-name','',[['div','af-title'],['span','af-caption']]],['b','af-cost']]],
 ['div','af-columns','',[['div','af-col'],['div','af-col']]],
 ['div','af-foot','',[['span','af-page-number']]]]];
const src=new Element(['div']);
for(const [half,art] of [[true,null],[false,null],[false,{key:'space-wolves',name:'Space Wolves',url:'test.png'}]]){
 let extra=0;
 for(const data of cases){
   content=data;
   const original=new Element(data);
   const pages=sandbox.forgeFitClean(src,{unit:{name:'test'}},half,new Element(['stage']),art);
   if(art)for(const page of pages){assert(page.querySelector('.af-frame'));assert.equal(page.querySelectorAll('.af-col')[1].children.length,0)}
   assert(pages.length);
   extra+=pages.length-1;
   for(const [a,b] of [['tbody > tr','tbody > tr'],['.stat','.af-stat'],['.profile-upgrade','.af-profile-upgrade'],['.ability-list > li','.af-ability-list > li']]){
     assert.equal(pages.reduce((n,p)=>n+p.querySelectorAll(b).length,0),original.querySelectorAll(a).length,a);
   }
   for(const p of pages)assert(parseFloat(p.style['--af-size'])>=(half?8:9));
 }
 console.log('PASS simulated',half?'A5':art?'A4 artwork':'A4',cases.length,'datasheets,',extra,'continuations');
}
for(const available of [278,520,760,794,960,1280]){
 for(const h of [561,1123])for(const limit of [0,450,780,1300]){
  const scale=sandbox.forgePreviewScale(794,h,available,limit);
  assert(scale>0&&scale<=1);
  assert(Math.ceil(794*scale)<=available);
  if(limit)assert(Math.ceil(h*scale)<=limit);
 }
}
vm.runInContext(fs.readFileSync('src/features/print-emblems.js','utf8'),sandbox);
const emblems=vm.runInContext("['generic-astartes','space-wolves','black-templars','blood-angels','dark-angels','ultramarines','imperial-fists','iron-hands','salamanders','white-scars','raven-guard','deathwatch','necrons','tyranids','orks'].map(forgeInsignia)",sandbox);
assert.equal(new Set(emblems).size,15);
for(const img of emblems)assert(decodeURIComponent(img).endsWith('</svg>'));
console.log('PASS 48 preview dimensions and 15 distinct local emblems');
