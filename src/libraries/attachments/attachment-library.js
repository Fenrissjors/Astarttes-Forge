(function(global){
  const aliases = Object.freeze({
    // Keep this table for spelling variants only. Eligibility itself comes from New Recruit.
    '1st company task force':'first company task force'
  });
  function normalize(value=''){
    return String(value||'')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g,'')
      .replace(/\u00a0/g,' ')
      .toLowerCase()
      .replace(/&/g,' and ')
      .replace(/\bthe\b/g,' ')
      .replace(/[^a-z0-9]+/g,' ')
      .replace(/\s+/g,' ')
      .trim();
  }
  function canonical(value=''){
    const key=normalize(value);
    return aliases[key] || key;
  }
  function parseDescription(text=''){
    const source=String(text||'').replace(/\r/g,'').replace(/\u00a0/g,' ');
    const marker=/this model can be attached to the following units\s*:/i;
    const match=marker.exec(source);
    if(!match){
      // Parse explicit host lists from compact New Recruit ability profiles.
      // Avoid interpreting unrelated Select or Target instructions as hosts.
      const clean=source.replace(/\*{2}|\^{2}/g,'');
      const inline=clean.match(/^(?:-\s*Restriction:\s*Leader for:?|Leader: may attach to|Valid attachment targets:|Joins:)\s*([^\n]+)/im);
      if(inline)return parseDescription('This model can be attached to the following units: '+inline[1].replace(/(?: only)?\.?$/i,'').replace(/;/g,','));
      const listed=clean.match(/Restriction: may join only\n((?:[ \t]+- [^\n]+(?:\n|$))+)/i);
      if(listed)return parseDescription('This model can be attached to the following units:\n'+listed[1]);
      const restricted=clean.match(/Restriction:[ \t]*([^\n]+)\n\s*-\s*Result:\s*Leader attachment allowed to these only/i);
      if(restricted)return parseDescription('This model can be attached to the following units: '+restricted[1]);
      const hosts=clean.match(/may join one of:[ \t]*\n((?:[ \t]+[-•][ \t]+[^\n]+(?:\n|$))+)/i);
      if(hosts)return parseDescription('This model can be attached to the following units:\n'+hosts[1]);
      for(const row of clean.split('\n')){
        const select=row.match(/\bselect:\s*(?:an?\s+)?(.+?)\s+(?:units? to join|\(attachment\))\.?\s*$/i);
        const labelled=row.match(/(?:support:\s*can join|leader of|attachable to|attach target \(optional\):|attachment is possible solely onto|attaches to:|can only lead one of:|may only join:|host among\s*→|may join any (?:one )?of these(?: \(listed in reverse order\))?:)\s*(.+)$/i);
        const names=(select?.[1]||labelled?.[1]||'').replace(/\s+units only[.]?$/i,'').replace(/\.$/,'').trim();
        if(names)return parseDescription('This model can be attached to the following units: '+names);
      }
      return [];
    }
    const tail=source.slice(match.index+match[0].length);
    const out=[];
    for(const raw of tail.split('\n')){
      const line=raw.replace(/^[\s■•▪◼◆●➤►*-]+/,'').trim();
      if(!line) {
        if(out.length) break;
        continue;
      }
      if(/^(you can attach|if you do|unless otherwise|before the battle)/i.test(line)) break;
      // New Recruit can put several hosts on one line. Keep commas inside
      // parenthesised qualifiers and do not assume any faction's unit suffixes.
      let depth=0, start=0;
      for(let i=0;i<=line.length;i++){
        if(line[i]==='(') depth++;
        if(line[i]===')' && depth) depth--;
        const joiner=depth?null:line.slice(i).match(/^\s+(?:or|\/)\s+/i);
        if(i===line.length || (line[i]===',' && !depth) || joiner){
          const name=line.slice(start,i).replace(/^[\s■•▪◼◆●➤►*-]+/,'').trim();
          if(canonical(name)) out.push(name);
          if(joiner)i+=joiner[0].length-1;
          start=i+1;
        }
      }
    }
    return [...new Map(out.map(name=>[canonical(name),name])).values()];
  }
  function matches(eligibleName, unitName){
    const eligible=canonical(eligibleName).replace('handflamers','hand flamers');
    const host=canonical(unitName);
    return eligible===host || (eligible==='acolyte hybrids' && /^acolyte hybrids with (autopistols|hand flamers)$/.test(host));
  }
  global.ATTACHMENT_LIBRARY=Object.freeze({version:'4.11.0-attachment-profiles',normalize,canonical,parseDescription,matches});
})(window);
