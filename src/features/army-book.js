// Forge Army Pack. A sheet is always a physical A4 page, including paired A5 cards.
const ForgeBook=(()=>{
  const names={cover:'Army cover',contents:'Contents',overview:'Army overview','army-rules':'Army & detachment rules',
    enhancements:'Selected enhancements','core-stratagems':'Core Stratagems','detachment-stratagems':'Detachment Stratagems',
    keywords:'Keyword reference',datasheets:'Datasheets'};
  const esc=v=>escapeHtml(String(v??''));
  const byId=id=>document.getElementById(id);
  const el=(cls,html='')=>{const node=document.createElement('div');node.className=cls;node.innerHTML=html;return node};
  let roster,order=[],pages=[],cursor=0,revision=0,ready=false,observer;
  const omitted=new Set();
  const walk=(root,visit)=>{if(root){visit(root);for(const child of root.children||[])walk(child,visit)}};

  function inventory(entries){
    const units=new Map(state.roster.map(e=>[e.id,unitById(e.unitId)]));
    const transport=new Map();
    for(const u of units.values()){
      if(!u)throw Error('Missing unit. Check the imported roster.');
      walk(u.structure,s=>{
        for(const id of s.embarkedIn||[])transport.set(u.sourceSelectionId,id);
        for(const id of s.passengers||[])transport.set(id,u.sourceSelectionId);
      });
    }
    const rows=[],upgrades=[],terms=new Map(),counted=new Set();
    const available=allEnhancements(),selected=allDetachments().flatMap(d=>d.selectedEnhancements||[]);
    for(const host of entries){
      const group=[];
      for(const [role,id] of [['',host.id],['Leader',host.leaderId],['Support',host.supportId]]){
        if(!id)continue;
        if(!units.has(id)||counted.has(id))throw Error('Check duplicate or missing attachments before printing.');
        counted.add(id);
        const unit=units.get(id),entry=state.roster.find(e=>e.id===id);
        let warlord=unit.tags?.some(tag=>/^warlord$/i.test(tag));
        walk(unit.structure,s=>{
          if(/^warlord$/i.test(s.name)||s.categories?.some(c=>/^warlord$/i.test(c)))warlord=true;
          for(const rule of s.rules||[]){
            const name=normaliseRuleName(rule.name||'');
            if(!rule.text||!(KEYWORD_LIBRARY?.isKeyword(name)||/^(deep strike|scouts?|stealth|deadly demise|infiltrators|feel no pain|lone operative|fights first|leader|support|firing deck|hover)\b/i.test(name)))continue;
            const key=name.toLowerCase()+'|'+rule.text.trim();
            terms.set(key,{name,text:rule.text});
          }
        });
        const manual=entry.enhancementId&&available.find(e=>e.id===entry.enhancementId);
        const chosen=[...(unit.selectedEnhancements||[])];
        if(manual&&!chosen.some(e=>e.name===manual.name))chosen.push(manual);
        for(const e of chosen){
          const ref=selected.find(x=>e.sourceSelectionId&&x.sourceSelectionId===e.sourceSelectionId)||available.find(x=>x.name===e.name);
          upgrades.push({name:e.name,owner:unit.name,points:e.points||0,text:e.text||ref?.text||unit.structuredAbilities?.find(a=>a.sourceSelectionId===e.sourceSelectionId)?.text||''});
        }
        const target=transport.get(unit.sourceSelectionId);
        const carrier=target&&[...units.values()].find(u=>u.sourceSelectionId===target);
        group.push({role,name:unit.name,warlord,carrier:carrier?.name,upgrades:chosen.map(e=>e.name),points:Number(unit.points||0)+Number(manual?.points||0)});
      }
      rows.push(group);
    }
    const total=rows.flat().reduce((n,r)=>n+r.points,0);
    if(counted.size!==state.roster.length||total!==rosterPoints())throw Error('Roster totals differ. Check attachments and points.');
    return {rows,upgrades,terms:[...terms.values()].sort((a,b)=>a.name.localeCompare(b.name)),total};
  }

  function references(data){
    const card=(title,body)=>({title,body});
    const rule=(prefix,r)=>card(prefix+r.name,formatDetachmentRuleText(r));
    const strat=(s,prefix='')=>{
      const r=structuredStratagem(s),f=stratagemFields(r);
      const fields=['when','target','effect','restriction'].filter(k=>f[k]).map(k=>'<p><strong>'+k.toUpperCase()+'</strong> '+esc(f[k])+'</p>').join('');
      return card(prefix+r.name+' · '+(r.cp??'—')+' CP','<b>'+esc(r.phase)+'</b>'+fields);
    };
    const dets=allDetachments();
    return {
      overview:data.rows.map(group=>card('',group.map(r=>'<div class="bk-unit"><div>'+
        (r.role?'<small>'+esc(r.role)+' · </small>':'')+'<strong>'+esc(r.name)+'</strong>'+(r.warlord?' <b class="bk-tag">WARLORD</b>':'')+
        (r.upgrades.length?'<div>'+esc(r.upgrades.join(' · '))+'</div>':'')+(r.carrier?'<div>Embarked in '+esc(r.carrier)+'</div>':'')+'</div><b>'+r.points+' pts</b></div>').join(''))),
      'army-rules':[...rosterArmyRules(dets,state.importedRules||[]).map(r=>card(r.name,formatOfficialRuleText(r.text,true))),
        ...dets.flatMap(d=>(d.rules||[]).map(r=>rule(d.name+' · ',r)))],
      enhancements:data.upgrades.map(e=>card(e.name+' · '+e.points+' pts','<b>'+esc(e.owner)+'</b>'+formatArmyRuleText(e.text||'No description in this export.'))),
      'core-stratagems':coreStratagems.map(s=>strat(s)),
      'detachment-stratagems':dets.flatMap(d=>(d.stratagems||[]).map(s=>strat(s,d.name+' · '))),
      keywords:data.terms.map(r=>card(r.name,formatArmyRuleText(r.text)))
    };
  }

  function number(sheets,hidden){
    let n=0;
    const sections=new Map();
    for(const p of sheets){
      p.number=hidden.has(p.id)?0:++n;
      if(p.number&&!['cover','contents'].includes(p.key)&&!sections.has(p.key))sections.set(p.key,p.number);
    }
    return {total:n,sections};
  }

  function compose(stage,entries,selected){
    const meta=state.importedMeta||{},data=inventory(entries),refs=references(data);
    const theme=smartTheme(state.theme),list=[];
    const identity=forgeFrameFor(entries[0],unitById(entries[0].unitId))?.name||String(meta.catalogue||meta.faction||'Army').split(' - ').pop();
    const title=meta.name||'Imported army';
    const create=(key,part,label=names[key])=>{
      const node=el('bk-sheet bk-'+key);
      node.style.setProperty('--bk-main',theme.primary);
      node.style.setProperty('--bk-text',theme.primaryText);
      node.style.setProperty('--bk-accent',theme.accent);
      const sheet={node,key,id:key+'-'+part,label};
      list.push(sheet);stage.append(node);
      if(key!=='datasheets'){
        if(key!=='cover')node.append(el('bk-heading','<div>'+esc(identity)+'</div><strong>'+esc(label)+'</strong>'));
        sheet.body=el('bk-body');
        node.append(sheet.body,el('bk-foot','<span>Astartes Forge · '+data.total+' pts</span><b></b>'));
      }
      return sheet;
    };
    if(selected.has('cover')){
      const page=create('cover',0);
      page.body.innerHTML='<div class="bk-brand">ASTARTES FORGE &nbsp; / &nbsp; ARMY PACK</div><div class="bk-hero"><div>'+esc(identity)+'</div><strong>'+esc(title)+'</strong><div>'+esc(detachmentDisplayName())+'</div></div><div class="bk-score">'+data.total+' pts &nbsp; / &nbsp; '+totalDetachmentPoints()+' DP</div>';
    }
    if(selected.has('contents'))create('contents',0);
    for(const [key,items] of Object.entries(refs)){
      if(!selected.has(key)||!items.length)continue;
      let part=1,page=create(key,part);
      const full=()=>page.body.scrollHeight>page.body.clientHeight+1||page.body.scrollWidth>page.body.clientWidth+1;
      const queue=items.slice();
      while(queue.length){
        const item=queue.shift();
        const block=el('bk-block',(item.title?'<div class="bk-title">'+esc(item.title)+'</div>':'')+'<div class="bk-copy">'+item.body+'</div>');
        page.body.append(block);
        if(!full())continue;
        block.remove();
        if(page.body.children.length){page=create(key,++part);queue.unshift(item);continue}
        // A single oversized rule must retain every word even at the minimum font size.
        const copy=block.querySelector('.bk-copy');
        for(const child of copy.querySelectorAll('p,li,div,br,h4,strong,section'))child.after(' ');
        const text=copy.textContent.trim();
        if(text.length<2)throw Error('Cannot fit '+item.title);
        const mid=Math.ceil(text.length/2),space=text.lastIndexOf(' ',mid);
        const cut=space>mid/2?space:mid;
        const next=item.title.replace(/ · continued$/,'')+' · continued';
        queue.unshift({title:item.title,body:esc(text.slice(0,cut))},{title:next,body:esc(text.slice(cut))});
      }
    }
    if(selected.has('datasheets')){
      const half=printPhysicalFormat()==='a5Landscape';
      const cards=entries.flatMap(e=>forgePrintPages(e,stage).map((node,i)=>({node,id:e.id+'-'+i,name:unitById(e.unitId).name})));
      for(const group of forgeSheetGroups(cards,half)){
        const page=create('datasheets',group.map(c=>c.id).join('/'),group.map(c=>c.name).join(' / '));
        if(half)page.node.classList.add('bk-pair');
        page.node.append(...group.map(c=>c.node));
      }
    }
    if(selected.has('overview')&&!data.rows.flat().some(row=>row.warlord)){
      const overview=list.find(p=>p.key==='overview');
      if(overview)overview.note='No Warlord specified in this export';
    }
    for(const p of list)p.node.remove();
    return list;
  }

  function paginate(){
    const {total,sections}=number(pages,omitted);
    for(const p of pages){
      const label=p.number?p.number+' / '+total:'Excluded';
      const foot=p.node.querySelector('.bk-foot b');
      if(foot)foot.textContent=label;
      if(p.key==='contents')p.body.innerHTML=[...sections].map(([key,n])=>'<div class="bk-line">'+esc(names[key])+'<b>'+n+'</b></div>').join('');
      for(const folio of p.node.querySelectorAll('.af-page-number')){
        folio.dataset.original ||=folio.textContent;
        folio.textContent=folio.dataset.original+' · '+label;
      }
    }
    byId('packPageEstimate').textContent=total+' A4 '+(total===1?'sheet':'s');
    byId('bkJump').replaceChildren(...pages.map(p=>new Option((p.number||'–')+' · '+p.label,p.id)));
    byId('generateArmyPack').disabled=!total||!ready;
    byId('bkReset').disabled=!omitted.size;
    show(cursor);
  }
  function show(index){
    cursor=Math.max(0,Math.min(index,pages.length-1));
    const page=pages[cursor],host=byId('packPreview');
    host.replaceChildren();
    byId('bkPrev').disabled=cursor===0;
    byId('bkNext').disabled=cursor>=pages.length-1;
    byId('bkInclude').disabled=!page;
    byId('bkInclude').checked=!!page?.number;
    if(!page)return;
    byId('bkJump').value=page.id;
    host.append(page.node);
    resize();
  }
  function resize(){
    const host=byId('packPreview'),node=host.firstElementChild;
    if(!node||!node.offsetWidth||!host.clientWidth)return;
    const scale=Math.min(1,host.clientWidth/node.offsetWidth);
    node.style.transform='scale('+scale+')';
    host.style.height=Math.ceil(node.offsetHeight*scale)+'px';
  }
  function arrange(entries){
    const map=new Map(entries.map(e=>[e.id,e]));
    order=order.filter(id=>map.has(id));
    for(const e of entries)if(!order.includes(e.id))order.push(e.id);
    const sorted=order.map(id=>map.get(id));
    byId('bkRows').replaceChildren(...sorted.map((entry,i)=>{
      const row=el('bk-row','<span>'+(i+1)+'. '+esc(unitById(entry.unitId)?.name)+'</span>');
      for(const delta of [-1,1]){
        const button=document.createElement('button');
        button.textContent=delta<0?'↑':'↓';
        button.title=delta<0?'Move up':'Move down';
        const j=i+delta;
        button.disabled=j<0||j>=order.length;
        button.onclick=()=>{
          [order[i],order[j]]=[order[j],order[i]];
          resetCards();refresh();
          byId('bkRows').children[j]?.querySelector('button:not(:disabled)')?.focus();
        };
        row.append(button);
      }
      return row;
    }));
    return sorted;
  }
  function resetCards(){for(const id of omitted)if(id.startsWith('datasheets-'))omitted.delete(id)}
  function bind(){
    if(observer)return;
    observer=new ResizeObserver(resize);
    observer.observe(byId('packPreview'));
    byId('bkJump').onchange=e=>show(e.target.selectedIndex);
    byId('bkPrev').onclick=()=>show(cursor-1);
    byId('bkNext').onclick=()=>show(cursor+1);
    byId('bkInclude').onchange=e=>{
      const id=pages[cursor].id;
      if(e.target.checked)omitted.delete(id);else omitted.add(id);
      paginate();
    };
    byId('bkReset').onclick=()=>{omitted.clear();paginate()};
    byId('bkFormat').onchange=e=>{
      cleanPrintSettings().layout=e.target.value;
      saveCleanPrintSettings();syncCleanPrintControls();resetCards();refresh();
    };
  }
  async function refresh(){
    if(!byId('print-center')?.classList.contains('active-view'))return;
    const run=++revision,report=byId('bkReport');
    ready=false;
    byId('generateArmyPack').disabled=true;
    byId('packPreviewTitle').textContent=state.importedMeta?.name||'No army imported';
    bind();
    if(roster!==state.roster){roster=state.roster;order=[];omitted.clear();cursor=0}
    const settings=cleanPrintSettings();
    if(byId('bkFormat').value!==settings.layout)resetCards();
    byId('bkFormat').value=settings.layout;
    const selected=new Set(selectedPackSections());
    if(byId('bkOrder').dataset.frame!==String(settings.frame)){
      resetCards();byId('bkOrder').dataset.frame=String(settings.frame);
    }
    byId('bkOrder').hidden=!selected.has('datasheets');
    byId('bkFormat').disabled=!selected.has('datasheets');
    pages=[];paginate();
    if(!roster.length||!selected.size){
      report.textContent=roster.length?'Select at least one section.':'Import a New Recruit roster first.';
      byId('bkRows').replaceChildren();return;
    }
    report.textContent='Checking the layout…';
    try{
      const entries=arrange(printableEntries());
      if(!entries.length)throw Error('Check the attached units.');
      if(document.fonts)await document.fonts.ready;
      await new Promise(resolve=>requestAnimationFrame(resolve));
      if(run!==revision)return;
      if(selected.has('datasheets')&&settings.frame!==false&&settings.layout==='a4-single'){
        const urls=new Set(entries.map(e=>forgeFrameFor(e,unitById(e.unitId))?.url).filter(Boolean));
        await Promise.all([...urls].map(async url=>{
          const img=new Image();img.src=url;
          try{await img.decode();forgeMissingFrames.delete(url)}catch{forgeMissingFrames.add(url)}
        }));
      }
      if(run!==revision)return;
      const built=forgeMeasureStage(stage=>compose(stage,entries,selected));
      if(!built.length)throw Error('No matching content in the selected sections.');
      const notes=[...selected].filter(k=>!built.some(p=>p.key===k)).map(k=>names[k]+' unavailable');
      for(const page of built)if(page.note)notes.push(page.note);
      if(built.some(p=>p.node.querySelector('[data-frame-fallback]')))notes.push('Clean layout used where artwork was unavailable');
      const images=built.flatMap(p=>[...p.node.querySelectorAll('img')]);
      await Promise.all(images.map(async img=>{
        try{await img.decode()}catch{
          if(img.classList.contains('af-frame'))throw Error('Artwork unavailable. Disable artwork in Print Preview.');
          img.remove();
        }
      }));
      if(run!==revision)return;
      pages=built;
      ready=true;paginate();
      check();
      report.textContent=['Layout checked',...notes].join(' · ');
    }catch(error){
      if(run!==revision)return;
      ready=false;
      byId('generateArmyPack').disabled=true;
      report.textContent='Print stopped. '+error.message;
    }
  }
  function check(){
    forgeMeasureStage(stage=>{
      for(const p of pages){
        if(!p.number)continue;
        const copy=p.node.cloneNode(true);
        copy.style.transform='';
        stage.append(copy);
        for(const box of [copy,...copy.querySelectorAll('.bk-body,.af-page,.af-columns')]){
          if(box.scrollHeight>box.clientHeight+1||box.scrollWidth>box.clientWidth+1)throw Error('Overflow on '+p.label+' (page '+p.number+').');
        }
        copy.remove();
      }
    });
  }
  function print(){
    if(!ready||!pages.some(p=>p.number))return;
    try{check()}catch(e){byId('bkReport').textContent=e.message;return}
    const root=el('bk-output');
    for(const p of pages)if(p.number){
      const copy=p.node.cloneNode(true);copy.style.transform='';root.append(copy);
    }
    document.body.append(root);
    document.body.classList.add('bk-print');
    const cleanup=()=>{root.remove();document.body.classList.remove('bk-print')};
    window.addEventListener('afterprint',cleanup,{once:true});
    try{window.print()}catch(e){cleanup();throw e}
  }
  return {refresh,print,inventory,references,number,compose};
})();
