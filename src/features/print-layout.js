// Clean print surfaces are measured at their physical size, before preview scaling.
// Each panel is moved as a unit unless it is taller than an entire column.
function forgePagePlan(items,capacity,gap,split){
  const columns=[[]];
  let height=0;
  const queue=items.slice();
  while(queue.length){
    const item=queue.shift();
    const h=item.height;
    if(!Number.isFinite(h)||h<0||capacity<=0)throw Error('Invalid print measurement');
    if(h>capacity){
      const parts=split(item);
      if(parts.length<2)throw Error('Print panel could not be divided');
      queue.unshift(...parts);
      continue;
    }
    const current=columns[columns.length-1];
    if(current.length && height+gap+h>capacity){
      columns.push([item]); height=h;
    }else{
      height+=h+(current.length?gap:0); current.push(item);
    }
  }
  return columns;
}

function forgeSheetGroups(cards,half){
  const pages=[];
  for(let i=0;i<cards.length;i+=half?2:1)pages.push(cards.slice(i,i+(half?2:1)));
  return pages;
}

function forgeMeasureStage(run){
  const stage=document.createElement('div');
  stage.className='af-measure';
  stage.setAttribute('aria-hidden','true');
  document.body.append(stage);
  try{return run(stage)}finally{stage.remove()}
}

function forgePageTemplate(source,half){
  const page=document.createElement('article');
  page.className='af-page'+(half?' af-half':'');
  for(const name of ['primary','primary-text','accent','ink']){
    const value=source.style.getPropertyValue('--card-'+name);
    if(value)page.style.setProperty('--af-'+name,value);
  }
  const paper=source.style.getPropertyValue('--print-surface');
  if(paper)page.style.setProperty('--af-paper',paper);
  page.innerHTML='<div class="af-head"><div class="af-name"><div class="af-caption"></div><div class="af-title"></div></div><b class="af-cost"></b></div><div class="af-columns"><div class="af-col"></div><div class="af-col"></div></div><div class="af-foot"><span>Astartes Forge</span><span class="af-page-number"></span></div>';
  for(const [to,from] of [['.af-title','.card-title'],['.af-cost','.card-points'],['.af-caption','.card-kicker']]){
    page.querySelector(to).textContent=source.querySelector(from)?.textContent||'';
  }
  const emblem=source.querySelector('.chapter-emblem img');
  if(emblem)page.querySelector('.af-head').prepend(emblem.cloneNode(true));
  return page;
}

function forgePanels(ctx){
  const body=document.createElement('div');
  body.innerHTML=unifiedDatasheetBody(ctx);
  const main=[],side=[];
  for(const node of [...body.children]){
    if(node.classList.contains('card-note'))continue;
    if(node.classList.contains('unified-stats'))main.push(...node.children);
    else if(node.querySelector('.weapon-table'))main.push(node);
    else if(node.classList.contains('combined-abilities'))side.push(...node.querySelectorAll(':scope > .card-section'));
    else side.push(node);
  }
  // Keep the clean layout independent of artwork and editor CSS.
  for(const panel of [...main,...side]){
    for(const element of [panel,...panel.querySelectorAll('[class]')]){
      element.className=[...element.classList].map(c=>'af-'+c).join(' ');
    }
    panel.classList.add('af-panel');
  }
  return {main,side};
}

// Half-open rectangles in the Blood Angels 1447 x 2048 reference space.
// Use the shared alpha-safe inset, including the narrowest side ornaments.
const AF_MASTER=Object.freeze({"canvas":[1447,2048],"body":[362,379,1084,1772],"folio":[362,1776,1084,1810],"title":[265,151,1044,257],"points":[1064,151,1208,257]});
const forgeMissingFrames=new Set();
function forgeFrameFor(entry,unit){
  const profiles=window.ASTARTES_CHAPTER_VISUAL_REGISTRY?.profiles;
  const meta=state.importedMeta||{};
  const faction=window.ASTARTES_FACTION_LIBRARY?.detect?.({catalogue:meta.catalogue,faction:meta.faction})?.id
    ||window.ASTARTES_ACTIVE_FACTION?.()||state.factionKey||meta.factionKey;
  if(!profiles||!faction)return null;
  let key=faction;
  if(faction==='adeptus-astartes'){
    const fromRoster=detectChapterName([state.importedMeta?.catalogue||'']);
    key=chapterPresetForName(fromRoster);
    if(key==='generic-astartes')key=artworkChapterKeyForEntry(entry,unit);
    if(!profiles[key]||['orks','tyranids','necrons'].includes(key))key='generic-astartes';
  }
  const profile=profiles[key],art=profile?.artwork;
  if(!art?.frameReady||!art.a4Frame||art.renderer!=='adaptive-datasheet'||art.validationStatus&&art.validationStatus!=='PASS')return null;
  return {key,name:profile.name||key,url:art.a4Frame};
}

function forgePlaceFrame(page,art){
  page.classList.add('af-framed');
  page.querySelector('.af-head').querySelector('img')?.remove();
  page.dataset.frameName=art.name;
  page.dataset.frameKey=art.key;
  const image=document.createElement('img');
  image.className='af-frame';
  image.alt='';
  image.src=art.url;
  page.prepend(image);
  if(['generic-astartes','deathwatch','iron-hands','raven-guard'].includes(art.key))page.classList.add('af-dark-plaque');
  const [w,h]=AF_MASTER.canvas;
  for(const [selector,[l,t,r,b]] of [['.af-name',AF_MASTER.title],['.af-cost',AF_MASTER.points],['.af-columns',AF_MASTER.body],['.af-foot',AF_MASTER.folio]]){
    Object.assign(page.querySelector(selector).style,{left:l/w*100+'%',top:t/h*100+'%',width:(r-l)/w*100+'%',height:(b-t)/h*100+'%'});
  }
}

function forgeFitPlaque(page){
  for(const [box,text,start] of [['.af-name','.af-title',21],['.af-cost','.af-cost',16]]){
    const area=page.querySelector(box),label=page.querySelector(text);
    for(let pt=start;pt>=9;pt-=.5){
      label.style.fontSize=pt+'pt';
      if(area.scrollHeight<=area.clientHeight && area.scrollWidth<=area.clientWidth)break;
      if(pt===9)return false;
    }
  }
  return true;
}

function forgeFitClean(source,ctx,half,stage,art=null){
  const page=forgePageTemplate(source,half);
  const {main,side}=forgePanels(ctx);
  const grid=page.querySelector('.af-columns');
  const [left,right]=grid.children;
  if(art){
    forgePlaceFrame(page,art);
    left.append(...main,...side);
  }else{left.append(...main);right.append(...side)}
  stage.append(page);
  const headline=page.querySelector('.af-title');
  if(art&&!forgeFitPlaque(page)){page.remove();return null}
  if(!art)for(let size=half?14:19;size>=10;size--){
    headline.style.fontSize=size+'pt';
    if(headline.scrollWidth<=headline.clientWidth+1 && headline.offsetHeight<=(half?44:62))break;
  }
  const sizes=half?[10,9.5,9,8.5,8]:[12,11.5,11,10.5,10,9.5,9];
  const ratios=half?[56,51,60,47,63]:[54,49,59,46,63];
  const room=()=>grid.getBoundingClientRect().height-4;
  const height=node=>node.getBoundingClientRect().height;
  const fits=node=>height(node)<=room() && node.scrollWidth<=node.clientWidth+1;
  const finish=pages=>{
    pages.forEach((current,i)=>{
      current.querySelector('.af-page-number').textContent=(half?'A5':'A4')+'   /   '+(i+1)+' of '+pages.length;
      const box=(art?current.querySelector('.af-columns'):current).getBoundingClientRect();
      if(current.scrollWidth>current.clientWidth+1 || current.scrollHeight>current.clientHeight+1 ||
         [...current.querySelectorAll('.af-panel')].some(el=>el.getBoundingClientRect().right>box.right+1 || el.getBoundingClientRect().bottom>box.bottom+1))
        throw Error('Content outside page for '+ctx.unit.name);
      current.dataset.parts=String(pages.length);
      current.remove();
    });
    return pages;
  };
  if(room()<=0)throw Error('No printable area. Open Print Preview and retry.');
  for(const size of sizes){
    page.style.setProperty('--af-size',size+'pt');
    if(art){if(fits(left))return finish([page]);continue}
    for(const width of ratios){
      grid.style.gridTemplateColumns='minmax(0,'+width+'fr) minmax(0,'+(100-width)+'fr)';
      if(fits(left) && fits(right))return finish([page]);
    }
    // Move complete rules or ability sections into spare space below the weapons.
    grid.style.gridTemplateColumns='repeat(2,minmax(0,1fr))';
    const panels=[...main,...side];
    const gap=parseFloat(getComputedStyle(left).rowGap)||0;
    const items=panels.map(el=>({el,height:height(el)}));
    if(items.some(x=>x.height>room()) || items.some(x=>x.el.scrollWidth>x.el.clientWidth+1))continue;
    const columns=forgePagePlan(items,room(),gap,()=>[]);
    if(columns.length<=2){
      left.replaceChildren(...columns[0].map(x=>x.el));
      right.replaceChildren(...(columns[1]||[]).map(x=>x.el));
      if(fits(left)&&fits(right))return finish([page]);
      left.replaceChildren(...main);right.replaceChildren(...side);
    }
  }
  // Reflow long cards in reading order. Preserve the table or ability heading on each fragment.
  const gap=parseFloat(getComputedStyle(left).rowGap)||0;
  const capacity=room();
  const measure=el=>{left.append(el);return {el,height:height(el)}};
  const split=({el})=>{
    const selectors=['tbody > tr','.af-ability-groups > .af-ability-group','.af-ability-list > li','.af-rule-title-groups > .af-rule-title-group','.af-profile-description > ul > li'];
    for(const selector of selectors){
      const count=el.querySelectorAll(selector).length;
      if(count<2)continue;
      return [0,1].map(part=>{
        const copy=el.cloneNode(true);
        copy.querySelectorAll(selector).forEach((row,i)=>{if(Number(i>=Math.ceil(count/2))!==part)row.remove()});
        return measure(copy);
      });
    }
    const text=el.innerText.trim();
    if(text.length<2)return [];
    const mid=Math.ceil(text.length/2);
    const space=text.lastIndexOf(' ',mid);
    const cut=space>mid/2?space:mid;
    return [text.slice(0,cut),text.slice(cut)].map(value=>{
      const part=document.createElement('div');
      part.className='af-panel af-prose';
      part.textContent=value;
      return measure(part);
    });
  };
  const flow=forgePagePlan([...main,...side].map(measure),capacity,gap,split);
  left.replaceChildren();right.replaceChildren();
  const pages=forgeSheetGroups(flow,!art).map(pair=>{
    const copy=page.cloneNode(true);
    stage.append(copy);
    const columns=copy.querySelectorAll('.af-col');
    pair.forEach((items,i)=>columns[i].append(...items.map(item=>item.el)));
    if([...columns].some(col=>!fits(col)))throw Error('Check print layout for '+ctx.unit.name);
    return copy;
  });
  page.remove();
  return finish(pages);
}

function forgePrintPages(entry,stage){
  const unit=unitById(entry.unitId);
  const source=printCardElement(entry);
  if(!source || !unit)throw Error('Missing datasheet. Check the roster selection.');
  const half=printPhysicalFormat()==='a5Landscape';
  const requested=!half&&cleanPrintSettings().frame!==false;
  const art=requested?forgeFrameFor(entry,unit):null;
  const ctx=artworkPrintContext(entry,unit);
  if(art&&!forgeMissingFrames.has(art.url)){
    const framed=forgeFitClean(source,ctx,false,stage,art);
    if(framed)return framed;
  }
  const pages=forgeFitClean(source,ctx,half,stage);
  if(requested)for(const page of pages)page.dataset.frameFallback=art&&!forgeMissingFrames.has(art.url)?'Title too long':'No available frame';
  return pages;
}

function forgePreviewScale(width,height,available,limit){
  return Math.min(1,Math.max(1,available-2)/Math.max(1,width),limit>2?(limit-2)/Math.max(1,height):1);
}
let forgePreviewId='',forgePreviewObserver;
function forgeRenderGallery(keepReport=false){
  const preview=document.getElementById('themePreview');
  const picker=document.getElementById('afUnitPicker');
  if(!preview||!picker)return;
  const entries=printableEntries();
  const status=document.getElementById('afLayoutStatus');
  const title=document.getElementById('printPreviewTitle');
  const badge=document.getElementById('printPreviewBadge');
  const previous=document.getElementById('afPrevious'),next=document.getElementById('afNext');
  const index=Math.max(0,entries.findIndex(e=>e.id===forgePreviewId));
  forgePreviewId=entries[index]?.id||'';
  const select=i=>{forgePreviewId=entries[i]?.id||'';forgeRenderGallery(true)};
  const audit=document.getElementById('afCheckLayout');
  if(!keepReport){
    forgeAuditGeneration++;
    document.getElementById('afLayoutReport').replaceChildren();
    audit.disabled=!entries.length;
  }
  audit.onclick=()=>forgeAudit(entries,select);
  picker.replaceChildren(...entries.map((e,i)=>new Option((i+1)+' · '+unitById(e.unitId).name,e.id)));
  picker.value=forgePreviewId;
  picker.disabled=!entries.length;
  picker.onchange=()=>select(picker.selectedIndex);
  previous.disabled=index===0;next.disabled=index>=entries.length-1;
  previous.onclick=()=>select(index-1);next.onclick=()=>select(index+1);
  document.getElementById('afPosition').textContent=entries.length?(index+1)+' / '+entries.length:'0 / 0';
  forgePreviewObserver?.disconnect();
  preview.replaceChildren();
  preview.classList.add('af-gallery');
  preview.scrollTop=0;preview.scrollLeft=0;
  if(!entries.length){
    title.textContent='Datasheet';badge.textContent='';status.textContent='';
    preview.textContent='Import a roster to preview its datasheets.';return;
  }
  title.textContent=unitById(entries[index].unitId).name;
  badge.textContent=printPhysicalFormat()==='a5Landscape'?'A5 landscape · 2 per A4':'A4 portrait';
  if(!preview.clientWidth)return;
  try{
    const cards=forgeMeasureStage(stage=>forgePrintPages(entries[index],stage));
    const first=cards[0];
    const label=first.dataset.frameName?first.dataset.frameName+' · A4 artwork':'Clean';
    status.textContent=(first.dataset.frameFallback?first.dataset.frameFallback+'. ':'')+
      label+' · '+first.style.getPropertyValue('--af-size')+' · '+cards.length+(cards.length===1?' card':' cards · continued in reading order');
    for(const card of cards){
      const image=card.querySelector('.af-frame');
      if(image){
        const missing=()=>{
          if(forgeMissingFrames.has(image.getAttribute('src')))return;
          forgeMissingFrames.add(image.getAttribute('src'));
          if(preview.contains(card))forgeRenderGallery();
        };
        image.addEventListener('error',missing,{once:true});
        if(image.complete&&!image.naturalWidth)queueMicrotask(missing);
      }
    }
    const shells=cards.map(card=>{
      const shell=document.createElement('div');
      shell.className='true-print-preview-shell';
      shell.append(card);preview.append(shell);return shell;
    });
    const zoom=document.getElementById('afPreviewSize');
    let lastWidth=0,lastHeight=0;
    const resize=()=>{
      if(!preview.clientWidth||(lastWidth===preview.clientWidth&&lastHeight===window.innerHeight))return;
      lastWidth=preview.clientWidth;lastHeight=window.innerHeight;
      const style=getComputedStyle(preview);
      const available=lastWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
      const heightLimit=parseFloat(style.maxHeight)-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);
      shells.forEach((shell,i)=>{
        const card=cards[i];
        const scale=forgePreviewScale(card.offsetWidth,card.offsetHeight,available,zoom.value==='width'?0:heightLimit);
        shell.style.width=Math.ceil(card.offsetWidth*scale)+'px';
        shell.style.height=Math.ceil(card.offsetHeight*scale)+'px';
        card.style.transform='scale('+scale+')';
        card.style.transformOrigin='top left';
      });
    };
    zoom.onchange=()=>{lastWidth=0;preview.scrollTop=0;resize()};
    resize();
    if(typeof ResizeObserver==='function'){
      forgePreviewObserver=new ResizeObserver(resize);forgePreviewObserver.observe(preview);
    }
  }catch(error){status.textContent=error.message;console.error(error)}
}
function forgePrintSheets(){
  const half=printPhysicalFormat()==='a5Landscape';
  return forgeMeasureStage(stage=>{
    const cards=printableEntries().flatMap(entry=>forgePrintPages(entry,stage));
    return forgeSheetGroups(cards,half).map(pair=>'<div class="print-sheet '+(half?'print-sheet-two-a5':'print-sheet-a4')+'">'+pair.map(c=>c.outerHTML).join('')+'</div>').join('');
  });
}

let forgeAuditGeneration=0;
async function forgeAudit(entries,select){
  const button=document.getElementById('afCheckLayout');
  const output=document.getElementById('afLayoutReport');
  const version=++forgeAuditGeneration;
  const half=printPhysicalFormat()==='a5Landscape';
  const checkedFrames=new Set();
  const issues=[];
  let total=0,continued=0,failed=0;
  button.disabled=true;
  try{
    if(document.fonts)await document.fonts.ready;
    for(const [index,entry] of entries.entries()){
      if(version!==forgeAuditGeneration)return;
      output.textContent='Checking '+(index+1)+' / '+entries.length+'…';
      await new Promise(resolve=>requestAnimationFrame(resolve));
      if(version!==forgeAuditGeneration)return;
      try{
        if(!half&&cleanPrintSettings().frame!==false){
          const art=forgeFrameFor(entry,unitById(entry.unitId));
          if(art&&!checkedFrames.has(art.url)){
            checkedFrames.add(art.url);
            const loaded=await new Promise(resolve=>{
              const img=new Image();
              img.onload=()=>resolve(true);
              img.onerror=()=>resolve(false);
              img.src=art.url;
            });
            if(version!==forgeAuditGeneration)return;
            if(loaded)forgeMissingFrames.delete(art.url);
            else forgeMissingFrames.add(art.url);
          }
        }
        const cards=forgeMeasureStage(stage=>forgePrintPages(entry,stage));
        const notes=[];
        if(!cards.length)throw Error('Missing datasheet');
        total+=cards.length;
        if(cards.length>1){continued++;notes.push(cards.length+' cards')}
        if(cards[0].dataset.frameFallback)notes.push('clean fallback');
        if(notes.length)issues.push([index,notes.join(' · ')]);
      }catch(error){failed++;issues.push([index,'Review · '+error.message])}
    }
    output.textContent=failed?failed+' sheets need review.':
      entries.length+' units · '+total+' cards · '+Math.ceil(total/(half?2:1))+' A4 sheets · '+continued+' continued';
    for(const [i,note] of issues){
      const link=document.createElement('button');
      link.type='button';
      link.textContent=unitById(entries[i].unitId).name+' · '+note;
      link.onclick=()=>select(i);
      output.append(link);
    }
  }finally{if(version===forgeAuditGeneration)button.disabled=false}
}
