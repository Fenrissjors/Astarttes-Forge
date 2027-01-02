(function(){
  'use strict';
  const trigger=document.getElementById('browseLibrary');
  if(!trigger)return;
  const library=window.ASTARTES_RULES_LIBRARY;
  const keys={'Adeptus Astartes':'adeptus-astartes',"T'au Empire":'tau-empire','Leagues of Votann':'leagues-of-votann','Genestealer Cults':'genestealer-cults',Orks:'orks' ,Necrons:'necrons',Tyranids:'tyranids'};
  const cards=library.listDetachments();
  const dialog=document.createElement('dialog');
  dialog.id='af-catalogue';
  dialog.setAttribute('aria-labelledby','af-library-title');
  dialog.innerHTML=`<header><form method="dialog"><button>Close</button></form>
    <p>ASTARTES FORGE &nbsp; / &nbsp; ${library.manifest.version} &nbsp; / &nbsp; MATCHED PLAY</p>
    <h2 id="af-library-title">Rules Library</h2>
    <div><select aria-label="Faction"></select><select aria-label="Detachment"></select>
    <input type="search" placeholder="Search this faction" aria-label="Search faction rules"></div>
    <small>Quick references · 2 Jan 2027 · Check full restrictions in the faction pack. Points come from your roster. December balance notes are selective.</small></header>
    <section aria-live="polite"></section>`;
  document.body.append(dialog);
  const [faction,pick]=dialog.querySelectorAll('select');
  const search=dialog.querySelector('input'), output=dialog.querySelector('section');
  for(const name of Object.keys(keys))faction.add(new Option(name==='Adeptus Astartes'?'Space Marines':name,name));
  const esc=escapeHtml;
  function show(){
    const query=library.normalise(search.value);
    const matches=s=>!query||library.normalise(s).includes(query);
    function group(title,items,all=false){
      const lines=items.filter(x=>all||matches([x.name,x.text,x.phase,x.target,x.effect].join(' '))).map(x=>{
        const cost=Number.isFinite(x.cp)?x.cp+' CP':Number.isFinite(x.points)?x.points+' pts':'';
        const text=x.kind==='stratagem'?[x.when,x.target,x.effect].filter(Boolean).join(' · '):x.text;
        const body=(x.kind==='army'||(x.kind==='detachment'&&text.startsWith('- **'))) && typeof formatArmyRuleText==='function'
          ?formatArmyRuleText(text):'<p>'+esc(text)+'</p>';
        return '<article><b>' +esc(x.name)+'</b><strong>'+esc(cost)+'</strong>'+body+'</article>';
      });
      return lines.length?'<h4>'+esc(title)+'</h4>'+lines.join(''):'';
    }
    let html=group('Army Rules',library.armyRulesByFaction[keys[faction.value]]);
    const key=keys[faction.value];
    html+=group('Abilities & keyword notes',library.factionNotes[key]);
    if(faction.value==='Adeptus Astartes'){
      for(const [key,items] of Object.entries(library.chapterRules)) html+=group('Chapter notes · '+key.replaceAll('-',' '),items);
    }
    const news=group('Core rules',library.coreUpdates)+group(faction.value,library.balanceNotes[key]||[]);
    if(news)html+='<details '+(query?'open':'')+'><summary>December 2026 · Balance updates</summary>'+news+'</details>';
    for(const d of cards.filter(x=>x.faction===faction.value && (query||x.id===pick.value))){
      const all=matches(d.name);
      const body=group('Detachment',d.rules,all)+group('Enhancements',d.enhancements,all)+group('Bindings',d.bindings,all)+group('Stratagems',d.stratagems,all);
      if(body)html+='<h3>'+esc(d.name)+' · '+d.dp+' DP</h3><small>'+esc(d.disposition)+'</small>'+body;
    }
    output.innerHTML=html||'<p>No matching references in this faction.</p>';
    output.scrollTop=0;
  }
  function populate(id){
    pick.replaceChildren();
    for(const d of cards.filter(x=>x.faction===faction.value).sort((a,b)=>a.name.localeCompare(b.name)))pick.add(new Option(d.name,d.id));
    if([...pick.options].some(o=>o.value===id))pick.value=id;
    search.value='';show();
  }
  faction.onchange=()=>populate();
  pick.onchange=()=>{search.value='';show()};
  search.oninput=show;
  trigger.onclick=()=>{
    const active=library.lookupDetachment(currentDetachment().name);
    faction.value=keys[active?.faction]?active.faction:'Adeptus Astartes';
    populate(active?.id);
    dialog.showModal();
  };
})();
