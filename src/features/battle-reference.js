// Independent quick reference. Never mutate roster selections, print filters or rule data.
const BattleReference=(()=>{
  const phases={all:'All phases',command:'Command',movement:'Movement',shooting:'Shooting',charge:'Charge',fight:'Fight',turn:'Start / end',special:'Other'};
  const groups={strats:'Stratagems',army:'Army & detachments',upgrades:'Enhancements',units:'Unit abilities',terms:'Keywords',pins:'★ Saved',all:'Everything'};
  const esc=v=>escapeHtml(String(v??''));
  const norm=v=>String(v||'').toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
  const id=k=>document.getElementById('br'+k);
  const initial=()=>({round:1,cp:0,turn:'both',phase:'all',pins:[]});
  let session=initial(),key='',cards=[],group='strats',query='',source='all',linked=false;
  function timing(rule){
    const raw=norm(rule.phase);
    const when=norm(rule.when);
    const parts=raw.split(/\s+or\s+|\s*\/\s*|,\s*/);
    return parts.map(part=>{
      const phase=Object.keys(phases).find(k=>k!=='all'&&k!=='special'&&stratagemPhaseMatches({phase:part},k))
        ||(/any phase/.test(part)?'any':'special');
      const detail=parts.length===1?when:'';
      const opponent=/\b(opponent|enemy)(?:'s)?\b/.test(part);
      const mine=/\byour (?!opponent)/.test(part);
      let turn='both';
      if(opponent!==mine)turn=opponent?'opp':'own';
      else if(!opponent&&phase!=='any'&&!/either|both|each turn/.test(part+' '+detail)){
        const theirs=/\b(?:opponent|enemy)(?:'s)? (?:\w+ phase|turn)\b/.test(detail);
        const ours=/\byour (?:\w+ phase|turn)\b/.test(detail);
        if(ours!==theirs)turn=ours?'own':'opp';
      }
      return {phase,turn};
    });
  }
  function matches(card,filter){
    if(filter.group==='pins'&&!filter.pins.includes(card.key))return false;
    if(!['all','pins',card.group].includes(filter.group))return false;
    if(filter.group==='strats'){
      if(filter.source!=='all'&&card.source!==filter.source)return false;
      if(!card.slots.some(s=>(filter.phase==='all'||s.phase===filter.phase||s.phase==='any')&&
        (filter.turn==='both'||s.turn==='both'||s.turn===filter.turn)))return false;
    }
    return norm(filter.query).split(' ').every(word=>card.search.includes(word));
  }
  function collect(){
    const out=[],dets=allDetachments(),seen=new Set();
    function add(category,origin,title,html,extra={}){
      const base=category+'|'+origin+'|'+title;
      const key=extra.unique?base+'|'+extra.unique:base;
      if(seen.has(key))return;
      seen.add(key);
      const search=norm([origin,title,extra.cost==null?'':extra.cost+' CP',extra.phase,html.replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/&#0?39;/g,"'")].join(' '));
      out.push({key,group:category,origin,title,html,search,...extra});
    }
    function strat(s,origin,source){
      const rule=structuredStratagem(s),f=stratagemFields(rule);
      const html=['when','target','effect','restriction'].filter(k=>f[k]).map(k=>'<div class="br-field"><strong>'+k.toUpperCase()+'</strong><div>'+esc(f[k])+'</div></div>').join('');
      add('strats',origin,rule.name,html,{slots:timing(rule),phase:rule.phase||'Check timing',cost:Number.isFinite(rule.cp)?rule.cp:null,source});
    }
    coreStratagems.forEach(s=>strat(s,'Core','core'));
    for(const d of dets)for(const s of d.stratagems||[])strat(s,d.name,'detachment');
    for(const r of rosterArmyRules(dets,state.importedRules||[]))add('army','Army rule',r.name,formatOfficialRuleText(r.text,true));
    for(const d of dets)for(const r of d.rules||[])add('army',d.name,r.name,formatDetachmentRuleText(r));
    for(const e of state.roster){
      const u=unitById(e.unitId);
      if(!u)continue;
      const upgrades=new Set((u.selectedEnhancements||[]).map(x=>x.sourceSelectionId).filter(Boolean));
      for(const a of u.structuredAbilities||[]){
        if(upgrades.has(a.sourceSelectionId))continue;
        const origin=[u.name,a.model!==u.name?a.model:''].filter(Boolean).join(' · ');
        add('units',origin,a.name,formatArmyRuleText(a.text),{unique:a.sourceProfileId||a.text});
      }
      if(!u.structuredAbilities?.length)for(const line of u.abilities||[]){
        const [name,...rest]=String(line).split(':');
        add('units',u.name,name,formatArmyRuleText(rest.join(':')||line));
      }
    }
    if(state.roster.length){
      let data;
      try{data=ForgeBook.inventory(printableEntries())}
      catch(error){id('Notice').textContent='Enhancements and keywords unavailable. '+error.message;return out}
      for(const e of data.upgrades)add('upgrades',e.owner+' · '+e.points+' pts',e.name,formatArmyRuleText(e.text||'No description in this export.'));
      for(const r of data.terms)add('terms','New Recruit',r.name,formatArmyRuleText(r.text));
    }
    return out;
  }
  function hydrate(saved){
    const result=initial();
    if(!saved)return result;
    for(const k of ['cp','round'])if(Number.isSafeInteger(saved[k])&&saved[k]>=result[k])result[k]=saved[k];
    if(['own','opp','both'].includes(saved.turn))result.turn=saved.turn;
    if(Object.hasOwn(phases,saved.phase))result.phase=saved.phase;
    if(Array.isArray(saved.pins))result.pins=saved.pins.filter(v=>typeof v==='string');
    return result;
  }
  function save(){
    if(!storageSet(key,JSON.stringify(session)))id('Notice').textContent='Storage unavailable. Changes last only during this session.';
  }
  function buttons(map,current,action){
    return Object.entries(map).map(([v,label])=>'<button type="button" data-br="'+action+'" data-val="'+v+'" aria-pressed="'+(current===v)+'">'+label+'</button>').join('');
  }
  function counters(){
    id('Round').textContent=session.round;
    id('CP').textContent=session.cp;
    id('Minus').disabled=!session.cp;
    id('Back').disabled=session.round===1;
  }
  function draw(){
    id('Timing').hidden=group!=='strats';
    counters();
    id('Turns').innerHTML=buttons({both:'Either turn',own:'Your turn',opp:'Opponent’s turn'},session.turn,'turn');
    id('Phases').innerHTML=buttons(phases,session.phase,'phase');
    id('Groups').innerHTML=buttons(groups,group,'group');
    id('Source').value=source;
    id('Search').value=query;
    const visible=cards.filter(c=>matches(c,{...session,query,group,source}));
    id('Count').textContent=visible.length+' '+(visible.length===1?'card':'cards');
    id('Cards').innerHTML=visible.map(c=>{
      const pinned=session.pins.includes(c.key),index=cards.indexOf(c);
      const badge=c.slots?'<span class="br-cost">'+(c.cost??'—')+' CP</span>':'';
      const phase=c.slots?.find(s=>s.phase===session.phase)||c.slots?.[0];
      return '<article class="br-card br-'+(phase?.phase||'rule')+'"><div class="br-cap"><span>'+esc(c.origin)+'</span>'+badge+
        '<button type="button" data-br="pin" data-val="'+index+'" aria-label="Save '+esc(c.title)+'" aria-pressed="'+pinned+'">'+(pinned?'★':'☆')+'</button></div>'+
        '<h3>'+esc(c.title)+'</h3>'+(c.phase?'<div class="br-when">'+esc(c.phase)+'</div>':'')+'<div class="br-copy">'+c.html+'</div></article>';
    }).join('')||'<div class="br-empty">'+(group==='pins'&&!session.pins.length?'Select ☆ on any card to save it here.':'No matches. Try another phase or search all cards.')+'</div>';
  }
  function action(kind,value){
    if(kind==='pin'){
      const card=cards[Number(value)];
      if(!card)return;
      session.pins=session.pins.includes(card.key)?session.pins.filter(k=>k!==card.key):[...session.pins,card.key];
    }else if(kind==='cp'||kind==='round'){
      session[kind]=Math.max(kind==='cp'?0:1,session[kind]+Number(value));
    }else if(kind==='reset'){
      if(!window.confirm('Start a new battle? Reset round, CP and filters. Saved cards remain.'))return;
      session={...initial(),pins:session.pins};source='all';query='';group='strats';
    }else if(kind==='group')group=value;
    else if(kind==='phase'||kind==='turn')session[kind]=value;
    else if(kind==='clear'){query='';source='all';session.phase='all';session.turn='both';group='all'}
    save();
    if(kind==='cp'||kind==='round')counters();else draw();
  }
  function open(){
    const root=document.getElementById('battle');
    if(!root?.classList.contains('active-view'))return;
    if(!linked){
      root.addEventListener('click',event=>{
        const b=event.target.closest('button[data-br]');
        if(!b)return;
        action(b.dataset.br,b.dataset.val);
        if(!b.isConnected)root.querySelector('[data-br="'+b.dataset.br+'"][data-val="'+b.dataset.val+'"]')?.focus({preventScroll:true});
      });
      id('Search').oninput=e=>{query=e.target.value;draw()};
      id('Source').onchange=e=>{source=e.target.value;draw()};
      linked=true;
    }
    const meta=state.importedMeta||{};
    const next='forgeBattle410:'+JSON.stringify([meta.name,meta.catalogue,meta.importedAt]);
    if(key!==next){
      key=next;session=hydrate(storageJson(key,null));group='strats';query='';source='all';
    }
    id('Army').textContent=meta.name||'Battle Reference';
    id('Notice').textContent=state.roster.length?detachmentDisplayName()+' · '+rosterPoints()+' pts':'Import a roster in Army Forge for faction and unit cards.';
    try{cards=collect();draw()}catch(error){cards=[];draw();id('Notice').textContent='Check your roster. '+error.message}
  }
  return {open,collect,timing,matches,hydrate};
})();
