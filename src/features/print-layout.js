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

function forgeFitClean(source,ctx,half,stage){
  const page=forgePageTemplate(source,half);
  const {main,side}=forgePanels(ctx);
  const grid=page.querySelector('.af-columns');
  const [left,right]=grid.children;
  left.append(...main);right.append(...side);
  stage.append(page);
  const headline=page.querySelector('.af-title');
  for(let size=half?14:19;size>=10;size--){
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
      const box=current.getBoundingClientRect();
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
  const pages=forgeSheetGroups(flow,true).map(pair=>{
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
  const art=!half && source.matches('.artwork-print-page,.adaptive-datasheet-artwork');
  if(art){
    stage.append(source);
    fitAdaptiveArtworkToPage(source);
    const panels=source.querySelector('.artwork-print-panels');
    const overflow=source.dataset.adaptiveFits==='false'||(panels && (panels.scrollHeight>panels.clientHeight+1||panels.scrollWidth>panels.clientWidth+1));
    source.remove();
    if(!overflow)return [source];
  }
  const pages=forgeFitClean(source,artworkPrintContext(entry,unit),half,stage);
  if(art)for(const page of pages)page.dataset.frameFallback='true';
  return pages;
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
  preview.scrollTop=0;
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
    const clean=first.classList.contains('af-page');
    status.textContent=(first.dataset.frameFallback?'Artwork area exceeded. Clean layout used. ':'')+
      (clean?'Clean · '+first.style.getPropertyValue('--af-size'):'Artwork')+' · '+cards.length+(cards.length===1?' card':' cards · continued in reading order');
    const shells=cards.map(card=>{
      const shell=document.createElement('div');
      shell.className='true-print-preview-shell';
      shell.append(card);preview.append(shell);return shell;
    });
    let lastWidth=0;
    const resize=()=>{
      if(lastWidth===preview.clientWidth||!preview.clientWidth)return;
      lastWidth=preview.clientWidth;
      shells.forEach((shell,i)=>{
        const card=cards[i];
        const scale=Math.min(1,Math.max(1,preview.clientWidth-26)/Math.max(1,card.offsetWidth));
        shell.style.width=card.offsetWidth*scale+'px';
        shell.style.height=card.offsetHeight*scale+'px';
        card.style.transform='scale('+scale+')';
        card.style.transformOrigin='top left';
      });
    };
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
